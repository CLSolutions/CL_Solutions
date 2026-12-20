import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

const MAX_DATA_URL_LENGTH = 200_000; // ~150 KB en base64
const ALLOWED_DATA_URL_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/png;base64,',
  'data:image/webp;base64,',
];

export async function PATCH(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  const session = await verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Sesión inválida.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const avatarUrl = body.avatarUrl === null ? null : String(body.avatarUrl ?? '').trim();

    if (avatarUrl !== null) {
      const isAllowedMime = ALLOWED_DATA_URL_PREFIXES.some((prefix) =>
        avatarUrl.startsWith(prefix)
      );

      if (!isAllowedMime) {
        return NextResponse.json(
          { error: 'Formato inválido. Usa una imagen JPG, PNG o WebP.' },
          { status: 400 }
        );
      }

      if (avatarUrl.length > MAX_DATA_URL_LENGTH) {
        return NextResponse.json(
          { error: 'La imagen es demasiado pesada. Intenta con una más pequeña.' },
          { status: 400 }
        );
      }
    }

    const sql = neon(process.env.DATABASE_URL!);
    await sql`
      UPDATE users
      SET avatar_url = ${avatarUrl}
      WHERE id = ${session.sub}
    `;

    return NextResponse.json({ avatarUrl });
  } catch (err) {
    console.error('[UPDATE_AVATAR_ERROR]', err);
    return NextResponse.json(
      { error: 'Error interno al actualizar la foto de perfil.' },
      { status: 500 }
    );
  }
}