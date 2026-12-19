import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { sql } from '@/lib/db';
import { decryptSecret, verifyTotp } from '@/lib/auth/crypto';
import {
  getCookieOptions,
  PRE_2FA_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPre2FAToken,
} from '@/lib/auth/session';

const verifySchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'El código debe tener 6 dígitos.'),
});

export async function POST(request: NextRequest) {
  try {
    const preToken = request.cookies.get(PRE_2FA_COOKIE_NAME)?.value;
    if (!preToken) {
      return NextResponse.json({ error: 'Sesión 2FA expirada. Inicie sesión nuevamente.' }, { status: 401 });
    }

    const prePayload = await verifyPre2FAToken(preToken);
    if (!prePayload) {
      return NextResponse.json({ error: 'Token 2FA inválido o expirado.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Código TOTP inválido.' }, { status: 400 });
    }

    const rows = await sql`
      SELECT u.id, u.full_name, u.two_factor_secret_enc, u.last_totp_step, u.is_active,
             r.code AS role_code, r.dashboard_path
      FROM users u
      INNER JOIN user_roles ur ON ur.user_id = u.id
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE u.id = ${prePayload.sub}
      LIMIT 1
    `;

    const user = rows[0];
    if (!user || !user.is_active || !user.two_factor_secret_enc) {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
    }

    const secret = decryptSecret(user.two_factor_secret_enc);
    const result = verifyTotp(secret, parsed.data.code);
    if (!result.valid || result.step === null) {
      return NextResponse.json({ error: 'Código incorrecto.' }, { status: 401 });
    }

    const updated = await sql`
      UPDATE users
      SET last_totp_step = ${result.step}, updated_at = NOW()
      WHERE id = ${user.id}
        AND (last_totp_step IS NULL OR last_totp_step < ${result.step})
      RETURNING id
    `;

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Código ya utilizado. Espere el siguiente token.' }, { status: 401 });
    }

    const sessionToken = await signSessionToken({
      sub: user.id,
      role: user.role_code,
      dashboardPath: user.dashboard_path,
      fullName: user.full_name,
    });

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
    await sql`
      INSERT INTO audit_logs (user_id, action, resource_type, resource_id, ip_address)
      VALUES (${user.id}, 'LOGIN_2FA_SUCCESS', 'AUTH', ${user.id}, ${ip})
    `;

    const response = NextResponse.json({ redirectTo: user.dashboard_path });
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, getCookieOptions(8 * 60 * 60));
    response.cookies.delete(PRE_2FA_COOKIE_NAME);
    return response;
  } catch (err) {
    console.error('[AUTH_2FA_ERROR]', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}