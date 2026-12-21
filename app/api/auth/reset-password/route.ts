import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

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

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: 'La nueva contraseña debe tener al menos 8 caracteres.' },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const sql = neon(process.env.DATABASE_URL!);

    const tokenRows = await sql`
      SELECT id, user_id
      FROM password_reset_tokens
      WHERE token_hash = ${tokenHash}
        AND used_at IS NULL
        AND expires_at > NOW()
      LIMIT 1
    `;

    const tokenRecord = tokenRows[0] as { id: string; user_id: string } | undefined;
    if (!tokenRecord) {
      return NextResponse.json(
        { error: 'El enlace de recuperación ha expirado o ya fue utilizado.' },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await Promise.all([
      sql`
        UPDATE users
        SET password_hash = ${passwordHash}
        WHERE id = ${tokenRecord.user_id}
      `,
      sql`
        UPDATE password_reset_tokens
        SET used_at = NOW()
        WHERE user_id = ${tokenRecord.user_id} AND used_at IS NULL
      `,
    ]);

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