import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { sendPasswordResetEmail } from '@/lib/email';

const TOKEN_TTL_MINUTES = 30;
const GENERIC_SUCCESS_MESSAGE =
  'Si el correo está registrado en nuestra plataforma, recibirás un enlace para restablecer tu contraseña.';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Ingresa un correo electrónico válido.' },
        { status: 400 }
      );
    }

    const sql = neon(process.env.DATABASE_URL!);
    const users = await sql`
      SELECT id, email
      FROM users
      WHERE LOWER(email) = ${email} AND is_active = TRUE
      LIMIT 1
    `;

    const user = users[0] as { id: string; email: string } | undefined;

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + TOKEN_TTL_MINUTES * 60 * 1000).toISOString();

      await sql`
        INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
        VALUES (${user.id}, ${tokenHash}, ${expiresAt})
      `;

      const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '');
      const origin = configuredOrigin || new URL(request.url).origin;
      const resetUrl = `${origin}/reset-password?token=${rawToken}`;

      try {
        await sendPasswordResetEmail({
          to: user.email,
          resetUrl,
          ttlMinutes: TOKEN_TTL_MINUTES,
        });
      } catch (mailError) {
        console.error('[FORGOT_PASSWORD_SMTP_ERROR]', mailError);
      }
    }

    return NextResponse.json({ message: GENERIC_SUCCESS_MESSAGE });
  } catch (err) {
    console.error('[FORGOT_PASSWORD_ERROR]', err);
    return NextResponse.json(
      { error: 'No se pudo procesar la solicitud en este momento.' },
      { status: 500 }
    );
  }
}