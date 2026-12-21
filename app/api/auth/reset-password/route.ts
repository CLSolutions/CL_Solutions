import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { hashPassword } from '@/lib/auth/crypto';
import { evaluatePasswordStrength } from '@/lib/auth/password-policy';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawToken = String(body.token ?? '').trim();
    const newPassword = String(body.password ?? '');

    if (!rawToken || rawToken.length !== 64) {
      return NextResponse.json(
        { error: 'El enlace de recuperación no es válido.' },
        { status: 400 }
      );
    }

    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.valid) {
      return NextResponse.json(
        { error: strength.errorMessage },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const tokenRows = await sql`
      UPDATE password_reset_tokens
      SET used_at = NOW()
      WHERE token_hash = ${tokenHash}
        AND used_at IS NULL
        AND expires_at > NOW()
      RETURNING user_id
    `;

    const tokenRecord = tokenRows[0] as { user_id: string } | undefined;
    if (!tokenRecord) {
      return NextResponse.json(
        { error: 'El enlace de recuperación ha expirado o ya fue utilizado.' },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(newPassword);

    await sql`
      UPDATE users
      SET password_hash = ${passwordHash},
          failed_login_attempts = 0,
          locked_until = NULL,
          updated_at = NOW()
      WHERE id = ${tokenRecord.user_id}
    `;

    await sql`
      UPDATE password_reset_tokens
      SET used_at = NOW()
      WHERE user_id = ${tokenRecord.user_id} AND used_at IS NULL
    `;

    return NextResponse.json({
      message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.',
    });
  } catch (err) {
    console.error('[RESET_PASSWORD_ERROR]', err);
    return NextResponse.json(
      { error: 'No se pudo restablecer la contraseña.' },
      { status: 500 }
    );
  }
}