import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE_NAME = 'cl_session';
export const PRE_2FA_COOKIE_NAME = 'cl_pre_2fa';

export interface SessionPayload {
  sub: string;
  role: string;
  dashboardPath: string;
  fullName: string;
}

export interface Pre2FAPayload {
  sub: string;
  purpose: '2fa_verify';
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET debe estar definida y tener al menos 32 caracteres.');
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    role: payload.role,
    dashboardPath: payload.dashboardPath,
    fullName: payload.fullName,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), { algorithms: ['HS256'] });
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.role !== 'string' ||
      typeof payload.dashboardPath !== 'string' ||
      typeof payload.fullName !== 'string'
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      role: payload.role,
      dashboardPath: payload.dashboardPath,
      fullName: payload.fullName,
    };
  } catch {
    return null;
  }
}

export async function signPre2FAToken(userId: string): Promise<string> {
  return new SignJWT({ purpose: '2fa_verify' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(getJwtSecret());
}

export async function verifyPre2FAToken(token: string): Promise<Pre2FAPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), { algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || payload.purpose !== '2fa_verify') {
      return null;
    }
    return { sub: payload.sub, purpose: '2fa_verify' };
  } catch {
    return null;
  }
}

export function getCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}