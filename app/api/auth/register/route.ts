import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { hashPassword } from '@/lib/auth/crypto';

const ALLOWED_DOC_TYPES = new Set(['CC', 'CE', 'TI', 'PASS']);

function normalizeDocument(value: string): string {
  return value.trim().replace(/[\s.-]/g, '').toUpperCase();
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const nombre = String(body.nombre ?? '').trim();
    const apellido = String(body.apellido ?? '').trim();
    const tipoDocumento = String(body.tipoDocumento ?? 'CC').trim().toUpperCase();
    const documento = normalizeDocument(String(body.documento ?? ''));
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');

    if (!nombre || !apellido || !documento || !email || !password) {
      return NextResponse.json(
        { error: 'Todos los campos son obligatorios.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_DOC_TYPES.has(tipoDocumento)) {
      return NextResponse.json(
        { error: 'Tipo de documento inválido.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'El correo electrónico no es válido.' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'La contraseña debe tener al menos 8 caracteres.' },
        { status: 400 }
      );
    }

    const sql = neon(process.env.DATABASE_URL!);

    const roleRows = await sql`
      SELECT id FROM roles WHERE code = 'CLIENTE' LIMIT 1
    `;
    const clienteRole = roleRows[0];
    if (!clienteRole) {
      return NextResponse.json(
        { error: 'Rol CLIENTE no disponible en el sistema.' },
        { status: 500 }
      );
    }

    const existing = await sql`
      SELECT id FROM users
      WHERE LOWER(email) = ${email}
         OR (tipo_documento = ${tipoDocumento} AND documento = ${documento})
      LIMIT 1
    `;

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Ya existe una cuenta registrada con ese correo o documento.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const inserted = await sql`
      INSERT INTO users (
        nombre,
        apellido,
        tipo_documento,
        documento,
        email,
        password_hash,
        is_active,
        two_factor_enabled,
        two_factor_secret_enc
      )
      VALUES (
        ${nombre},
        ${apellido},
        ${tipoDocumento},
        ${documento},
        ${email},
        ${passwordHash},
        TRUE,
        FALSE,
        NULL
      )
      RETURNING id, email, full_name
    `;

    const user = inserted[0];

    await sql`
      INSERT INTO user_roles (user_id, role_id)
      VALUES (${user.id}, ${clienteRole.id})
      ON CONFLICT DO NOTHING
    `;

    return NextResponse.json(
      {
        message: 'Cuenta de cliente creada exitosamente.',
        user: { id: user.id, email: user.email, fullName: user.full_name },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const dbErr = err as { code?: string };
    if (dbErr?.code === '23505') {
      return NextResponse.json(
        { error: 'Ya existe una cuenta registrada con ese correo o documento.' },
        { status: 409 }
      );
    }
    console.error('[REGISTER_ERROR]', err);
    return NextResponse.json(
      { error: 'Error interno al registrar la cuenta.' },
      { status: 500 }
    );
  }
}