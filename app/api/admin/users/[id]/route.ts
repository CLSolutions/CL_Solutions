import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

const ALLOWED_DOC_TYPES = new Set(['CC', 'CE', 'TI', 'PASS']);

function normalizeDocument(value: string): string {
  return value.trim().replace(/[\s.-]/g, '').toUpperCase();
}

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return { error: NextResponse.json({ error: 'No autenticado.' }, { status: 401 }) };
  }
  const session = await verifySessionToken(token);
  if (!session) {
    return { error: NextResponse.json({ error: 'Sesión inválida.' }, { status: 401 }) };
  }
  if (session.role !== 'ADMIN') {
    return { error: NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 }) };
  }
  return { session };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id: targetUserId } = await context.params;
  if (!targetUserId) {
    return NextResponse.json({ error: 'ID de usuario requerido.' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const nombre = String(body.nombre ?? '').trim();
    const apellido = String(body.apellido ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const tipoDocumento = String(body.tipoDocumento ?? 'CC').trim().toUpperCase();
    const documento = normalizeDocument(String(body.documento ?? ''));

    if (!nombre || !apellido || !email || !documento) {
      return NextResponse.json(
        { error: 'Nombre, apellido, correo y documento son obligatorios.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_DOC_TYPES.has(tipoDocumento)) {
      return NextResponse.json({ error: 'Tipo de documento inválido.' }, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'El correo electrónico no es válido.' },
        { status: 400 }
      );
    }

    const sql = neon(process.env.DATABASE_URL!);

    const collision = await sql`
      SELECT id FROM users
      WHERE id <> ${targetUserId}
        AND (LOWER(email) = ${email} OR (tipo_documento = ${tipoDocumento} AND documento = ${documento}))
      LIMIT 1
    `;
    if (collision.length > 0) {
      return NextResponse.json(
        { error: 'Ya existe otro usuario con ese correo o documento.' },
        { status: 409 }
      );
    }

    const updated = await sql`
      UPDATE users
      SET nombre = ${nombre},
          apellido = ${apellido},
          email = ${email},
          tipo_documento = ${tipoDocumento},
          documento = ${documento}
      WHERE id = ${targetUserId}
      RETURNING id, nombre, apellido, full_name, email, tipo_documento, documento, is_active, two_factor_enabled
    `;

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ user: updated[0] });
  } catch (err: unknown) {
    const dbErr = err as { code?: string };
    if (dbErr?.code === '23505') {
      return NextResponse.json(
        { error: 'Ya existe otro usuario con ese correo o documento.' },
        { status: 409 }
      );
    }
    console.error('[ADMIN_UPDATE_USER_ERROR]', err);
    return NextResponse.json(
      { error: 'Error interno al actualizar el usuario.' },
      { status: 500 }
    );
  }
}