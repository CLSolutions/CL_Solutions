import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import type { RoleCode } from '@/lib/dashboard/navigation';

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export async function requireApiRole(allowedRoles: RoleCode[]) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return {
      session: null,
      response: NextResponse.json({ error: 'No autenticado.' }, { status: 401 }),
    };
  }

  const session = await verifySessionToken(token);
  if (!session) {
    return {
      session: null,
      response: NextResponse.json({ error: 'Sesión inválida o expirada.' }, { status: 401 }),
    };
  }

  if (!allowedRoles.includes(session.role as RoleCode)) {
    return {
      session: null,
      response: NextResponse.json({ error: 'No autorizado para esta operación.' }, { status: 403 }),
    };
  }

  return { session, response: null };
}

export function getPgErrorCode(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code: unknown }).code);
  }
  return undefined;
}