import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import {
  decryptBackupPayload,
  type EncryptedBackupEnvelope,
} from '@/lib/security/backup-crypto';

interface DecryptedBackup {
  metadata: {
    aplicacion: string;
    versionEsquema: string;
  };
  data: {
    roles?: Array<{
      code: string;
      name: string;
      requires_2fa: boolean;
      dashboard_path: string;
    }>;
    products?: Array<{
      sku: string;
      name: string;
      slug: string;
      category: string;
      description: string;
      unit_price: number | string;
      stock_quantity: number;
      min_stock_alert: number;
      status: string;
    }>;
  };
}

export async function POST(request: Request) {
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
    const rawText = await request.text();
    if (rawText.length > 5_000_000) {
      return NextResponse.json(
        { error: 'El archivo excede el límite permitido de 5 MB.' },
        { status: 400 }
      );
    }

    const envelope = JSON.parse(rawText) as EncryptedBackupEnvelope;
    const decrypted = decryptBackupPayload<DecryptedBackup>(envelope);

    if (decrypted.metadata?.aplicacion !== 'CL Solutions Portal') {
      return NextResponse.json(
        { error: 'El respaldo no pertenece a CL Solutions Portal.' },
        { status: 400 }
      );
    }

    const sql = neon(process.env.DATABASE_URL!);
    let restoredRoles = 0;
    let restoredProducts = 0;

    if (Array.isArray(decrypted.data.roles)) {
      for (const r of decrypted.data.roles) {
        if (!r.code || !r.name || !r.dashboard_path) continue;
        await sql`
          INSERT INTO roles (code, name, requires_2fa, dashboard_path)
          VALUES (${r.code}, ${r.name}, ${Boolean(r.requires_2fa)}, ${r.dashboard_path})
          ON CONFLICT (code) DO UPDATE SET
            name = EXCLUDED.name,
            requires_2fa = EXCLUDED.requires_2fa,
            dashboard_path = EXCLUDED.dashboard_path
        `;
        restoredRoles++;
      }
    }

    if (Array.isArray(decrypted.data.products)) {
      for (const p of decrypted.data.products) {
        if (!p.sku || !p.name || !p.slug || !p.category) continue;
        await sql`
          INSERT INTO products (
            sku, name, slug, category, description,
            unit_price, stock_quantity, min_stock_alert, status
          )
          VALUES (
            ${p.sku}, ${p.name}, ${p.slug}, ${p.category}, ${p.description ?? ''},
            ${Number(p.unit_price) || 0}, ${Math.max(0, Number(p.stock_quantity) || 0)},
            ${Math.max(0, Number(p.min_stock_alert) || 0)}, ${p.status ?? 'ACTIVO'}
          )
          ON CONFLICT (sku) DO UPDATE SET
            name = EXCLUDED.name,
            category = EXCLUDED.category,
            description = EXCLUDED.description,
            unit_price = EXCLUDED.unit_price,
            stock_quantity = EXCLUDED.stock_quantity,
            min_stock_alert = EXCLUDED.min_stock_alert,
            status = EXCLUDED.status,
            updated_at = NOW()
        `;
        restoredProducts++;
      }
    }

    return NextResponse.json({
      message: 'Restauración completada de forma segura.',
      restored: {
        roles: restoredRoles,
        products: restoredProducts,
      },
    });
  } catch (err) {
    console.error('[ADMIN_BACKUP_RESTORE_ERROR]', err);
    return NextResponse.json(
      { error: 'Archivo corrupto, alterado o clave de cifrado incorrecta.' },
      { status: 400 }
    );
  }
}