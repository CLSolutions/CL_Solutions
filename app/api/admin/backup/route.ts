import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { encryptBackupPayload } from '@/lib/security/backup-crypto';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  const session = await verifySessionToken(token);
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
  }

  try {
    const sql = neon(process.env.DATABASE_URL!);
    const [roles, products, users, userRoles] = await Promise.all([
      sql`SELECT code, name, requires_2fa, dashboard_path FROM roles ORDER BY code ASC`,
      sql`
        SELECT sku, name, slug, category, description, unit_price,
               stock_quantity, min_stock_alert, status
        FROM products
        ORDER BY sku ASC
      `,
      sql`
        SELECT id, nombre, apellido, full_name, email, tipo_documento,
               documento, is_active, two_factor_enabled, created_at
        FROM users
        ORDER BY created_at ASC
      `,
      sql`SELECT user_id, role_id FROM user_roles`,
    ]);

    const payload = {
      metadata: {
        aplicacion: 'CL Solutions Portal',
        generadoPor: `${session.fullName} (${session.sub})`,
        fechaGeneracion: new Date().toISOString(),
        versionEsquema: '1.1',
      },
      data: {
        roles,
        products,
        users,
        user_roles: userRoles,
      },
    };

    const encrypted = encryptBackupPayload(payload);
    const fileName = `respaldo-seguro-cl-solutions-${new Date().toISOString().slice(0, 10)}.clbak.json`;

    return new NextResponse(JSON.stringify(encrypted, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[ADMIN_BACKUP_ENCRYPT_ERROR]', err);
    return NextResponse.json(
      { error: 'No se pudo generar la copia de seguridad cifrada.' },
      { status: 500 }
    );
  }
}