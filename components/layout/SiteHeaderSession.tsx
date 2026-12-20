import Link from 'next/link';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export async function SiteHeaderSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    return (
      <Link
        href="/login"
        className="rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-blue"
      >
        Iniciar sesión
      </Link>
    );
  }

  let avatarUrl: string | null = null;
  try {
    const databaseUrl = process.env.DATABASE_URL;
    if (databaseUrl) {
      const sql = neon(databaseUrl);
      const rows = await sql`
        SELECT avatar_url
        FROM users
        WHERE id = ${session.sub}
        LIMIT 1
      `;
      avatarUrl = (rows[0]?.avatar_url as string | null) ?? null;
    }
  } catch (err) {
    console.error('[SITE_HEADER_SESSION_AVATAR_ERROR]', err);
    avatarUrl = null;
  }

  return (
    <Link
      href={session.dashboardPath}
      className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-3 pr-1.5 text-brand-navy transition hover:bg-slate-100"
    >
      <div className="text-right">
        <p className="text-xs font-semibold leading-tight text-brand-navy">
          {session.fullName}
        </p>
        <p className="text-[10px] uppercase tracking-wider text-slate-500">
          Ir a mi panel
        </p>
      </div>
      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-brand-navy/10 ring-1 ring-brand-navy/20">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={session.fullName}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-brand-navy">
            {getInitials(session.fullName)}
          </span>
        )}
      </div>
    </Link>
  );
}