import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { encryptSecret, generateTotpSecret, hashPassword } from '@/lib/auth/crypto';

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

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const sql = neon(process.env.DATABASE_URL!);
  const users = await sql`
    SELECT
      u.id,
      u.full_name,
      u.email,
      u.tipo_documento,
      u.documento,
      u.is_active,
      u.two_factor_enabled,
      u.created_at,
      r.code AS role_code,
      r.name AS role_name
    FROM users u
    INNER JOIN user_roles ur ON ur.user_id = u.id
    INNER JOIN roles r ON r.id = ur.role_id
    ORDER BY u.created_at DESC
    LIMIT 100
  `;

  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const nombre = String(body.nombre ?? '').trim();
    const apellido = String(body.apellido ?? '').trim();
    const tipoDocumento = String(body.tipoDocumento ?? 'CC').trim().toUpperCase();
    const documento = normalizeDocument(String(body.documento ?? ''));
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const roleCode = String(body.roleCode ?? '').trim().toUpperCase();

    if (!nombre || !apellido || !documento || !email || !password || !roleCode) {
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

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'La contraseña debe tener al menos 8 caracteres.' },
        { status: 400 }
      );
    }

    const sql = neon(process.env.DATABASE_URL!);

    const roleRows = await sql`
      SELECT id, code, name, requires_2fa
      FROM roles
      WHERE code = ${roleCode}
      LIMIT 1
    `;
    const role = roleRows[0];
    if (!role) {
      return NextResponse.json({ error: 'Rol no encontrado.' }, { status: 400 });
    }

    const existing = await sql`
      SELECT id FROM users
      WHERE LOWER(email) = ${email}
         OR (tipo_documento = ${tipoDocumento} AND documento = ${documento})
      LIMIT 1
    `;

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Ya existe un usuario con ese correo o documento.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const requires2fa = Boolean(role.requires_2fa);
    const totpSecret = requires2fa ? generateTotpSecret() : null;
    const totpSecretEnc = totpSecret ? encryptSecret(totpSecret) : null;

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
        ${requires2fa},
        ${totpSecretEnc}
      )
      RETURNING id, full_name, email, tipo_documento, documento, is_active, two_factor_enabled, created_at
    `;

    const user = inserted[0];

    await sql`
      INSERT INTO user_roles (user_id, role_id)
      VALUES (${user.id}, ${role.id})
      ON CONFLICT DO NOTHING
    `;

    return NextResponse.json(
      {
        user: {
          ...user,
          role_code: role.code,
          role_name: role.name,
        },
        twoFactorSetup: totpSecret
          ? {
              secret: totpSecret,
              otpauthUrl: `otpauth://totp/CL%20Solutions:${encodeURIComponent(email)}?secret=${totpSecret}&issuer=CL%20Solutions`,
            }
          : null,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const dbErr = err as { code?: string };
    if (dbErr?.code === '23505') {
      return NextResponse.json(
        { error: 'Ya existe un usuario con ese correo o documento.' },
        { status: 409 }
      );
    }
    console.error('[ADMIN_CREATE_USER_ERROR]', err);
    return NextResponse.json(
      { error: 'Error interno al crear el usuario.' },
      { status: 500 }
    );
  }
}