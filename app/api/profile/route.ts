import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

const ALLOWED_DOC_TYPES = new Set(['CC', 'CE', 'TI', 'PASS']);

function normalizeDocument(value: string): string {
  return value.trim().replace(/[\s.-]/g, '').toUpperCase();
}

async function requireSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return { error: NextResponse.json({ error: 'No autenticado.' }, { status: 401 }) };
  }
  const session = await verifySessionToken(token);
  if (!session) {
    return { error: NextResponse.json({ error: 'Sesión inválida.' }, { status: 401 }) };
  }
  return { session };
}

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`
    SELECT id, nombre, apellido, full_name, email, tipo_documento, documento
    FROM users
    WHERE id = ${auth.session.sub}
    LIMIT 1
  `;

  const user = rows[0];
  if (!user) {
    return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 });
  }

  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const isAdmin = auth.session.role === 'ADMIN';
  const userId = auth.session.sub;

  try {
    const body = await request.json();
    const nombre = String(body.nombre ?? '').trim();
    const apellido = String(body.apellido ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();

    const triesToEditDocument =
      body.documento !== undefined || body.tipoDocumento !== undefined;

    if (triesToEditDocument && !isAdmin) {
      return NextResponse.json(
        { error: 'Solo un administrador puede modificar el tipo o número de documento.' },
        { status: 403 }
      );
    }

    if (!nombre || !apellido || !email) {
      return NextResponse.json(
        { error: 'Nombre, apellido y correo electrónico son obligatorios.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'El correo electrónico no es válido.' },
        { status: 400 }
      );
    }

    const sql = neon(process.env.DATABASE_URL!);

    if (isAdmin && triesToEditDocument) {
      const tipoDocumento = String(body.tipoDocumento ?? 'CC').trim().toUpperCase();
      const documento = normalizeDocument(String(body.documento ?? ''));

      if (!ALLOWED_DOC_TYPES.has(tipoDocumento)) {
        return NextResponse.json({ error: 'Tipo de documento inválido.' }, { status: 400 });
      }
      if (!documento) {
        return NextResponse.json({ error: 'El número de documento es obligatorio.' }, { status: 400 });
      }

      const collision = await sql`
        SELECT id FROM users
        WHERE id <> ${userId}
          AND (LOWER(email) = ${email} OR (tipo_documento = ${tipoDocumento} AND documento = ${documento}))
        LIMIT 1
      `;
      if (collision.length > 0) {
        return NextResponse.json(
          { error: 'El correo o documento ya está registrado por otro usuario.' },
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
        WHERE id = ${userId}
        RETURNING id, nombre, apellido, full_name, email, tipo_documento, documento
      `;

      return NextResponse.json({ user: updated[0] });
    }

    const emailCollision = await sql`
      SELECT id FROM users
      WHERE id <> ${userId} AND LOWER(email) = ${email}
      LIMIT 1
    `;
    if (emailCollision.length > 0) {
      return NextResponse.json(
        { error: 'El correo electrónico ya está en uso por otra cuenta.' },
        { status: 409 }
      );
    }

    const updated = await sql`
      UPDATE users
      SET nombre = ${nombre},
          apellido = ${apellido},
          email = ${email}
      WHERE id = ${userId}
      RETURNING id, nombre, apellido, full_name, email, tipo_documento, documento
    `;

    return NextResponse.json({ user: updated[0] });
  } catch (err: unknown) {
    const dbErr = err as { code?: string };
    if (dbErr?.code === '23505') {
      return NextResponse.json(
        { error: 'El correo o documento ya está registrado por otro usuario.' },
        { status: 409 }
      );
    }
    console.error('[PROFILE_UPDATE_ERROR]', err);
    return NextResponse.json(
      { error: 'Error interno al actualizar el perfil.' },
      { status: 500 }
    );
  }
}