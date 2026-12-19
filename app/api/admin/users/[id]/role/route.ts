import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { encryptSecret, generateTotpSecret } from '@/lib/auth/crypto';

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

  if (String(auth.session.sub) === String(targetUserId)) {
    return NextResponse.json(
      { error: 'No puedes modificar tu propio rol de administrador.' },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const roleCode = String(body.roleCode ?? '').trim().toUpperCase();

    if (!roleCode) {
      return NextResponse.json({ error: 'El rol es obligatorio.' }, { status: 400 });
    }

    const sql = neon(process.env.DATABASE_URL!);

    const [roleRows, userRows] = await Promise.all([
      sql`
        SELECT id, code, name, requires_2fa
        FROM roles
        WHERE code = ${roleCode}
        LIMIT 1
      `,
      sql`
        SELECT id, email, two_factor_enabled
        FROM users
        WHERE id = ${targetUserId}
        LIMIT 1
      `,
    ]);

    const newRole = roleRows[0];
    const targetUser = userRows[0];

    if (!newRole) {
      return NextResponse.json({ error: 'Rol no encontrado.' }, { status: 404 });
    }
    if (!targetUser) {
      return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 });
    }

    const requires2fa = Boolean(newRole.requires_2fa);
    let totpSecret: string | null = null;

    if (requires2fa && !targetUser.two_factor_enabled) {
      totpSecret = generateTotpSecret();
      const totpSecretEnc = encryptSecret(totpSecret);

      await sql`
        UPDATE users
        SET two_factor_enabled = TRUE,
            two_factor_secret_enc = ${totpSecretEnc}
        WHERE id = ${targetUserId}
      `;
    } else if (!requires2fa && targetUser.two_factor_enabled) {
      await sql`
        UPDATE users
        SET two_factor_enabled = FALSE,
            two_factor_secret_enc = NULL
        WHERE id = ${targetUserId}
      `;
    }

    await sql`DELETE FROM user_roles WHERE user_id = ${targetUserId}`;
    await sql`
      INSERT INTO user_roles (user_id, role_id)
      VALUES (${targetUserId}, ${newRole.id})
    `;

    return NextResponse.json({
      user: {
        id: targetUserId,
        email: targetUser.email,
        role_code: newRole.code,
        role_name: newRole.name,
        two_factor_enabled: requires2fa,
      },
      twoFactorSetup: totpSecret
        ? {
            secret: totpSecret,
            otpauthUrl: `otpauth://totp/CL%20Solutions:${encodeURIComponent(String(targetUser.email))}?secret=${totpSecret}&issuer=CL%20Solutions`,
          }
        : null,
    });
  } catch (err) {
    console.error('[ADMIN_UPDATE_ROLE_ERROR]', err);
    return NextResponse.json(
      { error: 'Error interno al actualizar el rol.' },
      { status: 500 }
    );
  }
}