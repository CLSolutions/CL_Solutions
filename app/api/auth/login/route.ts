import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { sql } from '@/lib/db';
import { verifyPassword } from '@/lib/auth/crypto';
import {
  getCookieOptions,
  PRE_2FA_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signPre2FAToken,
  signSessionToken,
} from '@/lib/auth/session';

const loginSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('email'),
    email: z.string().trim().email().max(191).transform((v) => v.toLowerCase()),
    password: z.string().min(1).max(200),
  }),
  z.object({
    mode: z.literal('document'),
    tipoDocumento: z.enum(['CC', 'CE', 'TI', 'PASS']),
    documento: z.string().trim().min(3).max(20).transform((v) => v.replace(/[\s.-]/g, '').toUpperCase()),
    password: z.string().min(1).max(200),
  }),
]);

const DUMMY_HASH =
  'scrypt:16384:00000000000000000000000000000000:' + '0'.repeat(128);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos de acceso inválidos.' }, { status: 400 });
    }

    const data = parsed.data;
    const rows =
      data.mode === 'email'
        ? await sql`
            SELECT u.id, u.full_name, u.password_hash, u.is_active, u.two_factor_enabled,
                   u.failed_login_attempts, u.locked_until,
                   r.code AS role_code, r.requires_2fa, r.dashboard_path
            FROM users u
            INNER JOIN user_roles ur ON ur.user_id = u.id
            INNER JOIN roles r ON r.id = ur.role_id
            WHERE LOWER(u.email) = ${data.email}
            LIMIT 1
          `
        : await sql`
            SELECT u.id, u.full_name, u.password_hash, u.is_active, u.two_factor_enabled,
                   u.failed_login_attempts, u.locked_until,
                   r.code AS role_code, r.requires_2fa, r.dashboard_path
            FROM users u
            INNER JOIN user_roles ur ON ur.user_id = u.id
            INNER JOIN roles r ON r.id = ur.role_id
            WHERE u.tipo_documento = ${data.tipoDocumento} AND u.documento = ${data.documento}
            LIMIT 1
          `;

    const user = rows[0];
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;

    if (!user) {
      await verifyPassword(data.password, DUMMY_HASH);
      return NextResponse.json({ error: 'Credenciales inválidas.' }, { status: 401 });
    }

    if (!user.is_active) {
      return NextResponse.json({ error: 'Cuenta desactivada. Contacte al administrador.' }, { status: 403 });
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return NextResponse.json(
        { error: 'Cuenta bloqueada temporalmente por múltiples intentos fallidos.' },
        { status: 423 }
      );
    }

    const validPassword = await verifyPassword(data.password, user.password_hash);
    if (!validPassword) {
      const attempts = Number(user.failed_login_attempts) + 1;
      const shouldLock = attempts >= 5;

      await sql`
        UPDATE users
        SET failed_login_attempts = ${attempts},
            locked_until = ${shouldLock ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null},
            updated_at = NOW()
        WHERE id = ${user.id}
      `;

      await sql`
        INSERT INTO audit_logs (user_id, action, resource_type, resource_id, ip_address, metadata)
        VALUES (${user.id}, 'LOGIN_FAILED', 'AUTH', ${user.id}, ${ip}, ${JSON.stringify({ mode: data.mode, locked: shouldLock })}::jsonb)
      `;

      return NextResponse.json({ error: 'Credenciales inválidas.' }, { status: 401 });
    }

    await sql`
      UPDATE users
      SET failed_login_attempts = 0, locked_until = NULL, updated_at = NOW()
      WHERE id = ${user.id}
    `;

    if (user.requires_2fa && user.two_factor_enabled) {
      const preToken = await signPre2FAToken(user.id);
      const response = NextResponse.json({ requires2FA: true, redirectTo: '/login/2fa' });
      response.cookies.set(PRE_2FA_COOKIE_NAME, preToken, getCookieOptions(5 * 60));
      return response;
    }

    const sessionToken = await signSessionToken({
      sub: user.id,
      role: user.role_code,
      dashboardPath: user.dashboard_path,
      fullName: user.full_name,
    });

    await sql`
      INSERT INTO audit_logs (user_id, action, resource_type, resource_id, ip_address, metadata)
      VALUES (${user.id}, 'LOGIN_SUCCESS', 'AUTH', ${user.id}, ${ip}, ${JSON.stringify({ mode: data.mode })}::jsonb)
    `;

    const response = NextResponse.json({
      requires2FA: false,
      redirectTo: user.dashboard_path,
    });
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, getCookieOptions(8 * 60 * 60));
    response.cookies.delete(PRE_2FA_COOKIE_NAME);
    return response;
  } catch (err) {
    console.error('[AUTH_LOGIN_ERROR]', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}