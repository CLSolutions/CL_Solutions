import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import {
  ROLE_LABELS,
  ROLE_NAVIGATION,
  type RoleCode,
} from '@/lib/dashboard/navigation';

interface RoleUserRow {
  is_active: boolean;
  two_factor_enabled: boolean;
  created_at: string;
}

function formatDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
  }).format(d);
}

interface RoleOverviewProps {
  requiredRole: RoleCode;
  title: string;
  description: string;
}

async function RoleOverviewContent({
  requiredRole,
  title,
  description,
}: RoleOverviewProps) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');
  if (session.role !== requiredRole) redirect(session.dashboardPath);

  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`
    SELECT is_active, two_factor_enabled, created_at
    FROM users
    WHERE id = ${session.sub}
    LIMIT 1
  `;

  const user = rows[0] as RoleUserRow | undefined;
  if (!user) redirect('/login');

  const quickLinks = ROLE_NAVIGATION[requiredRole].slice(1);

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl bg-brand-navy p-6 text-white shadow-md md:p-8">
        <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/90 ring-1 ring-white/15">
          {ROLE_LABELS[requiredRole]}
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight md:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-white/75">{description}</p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Estado de Cuenta
          </p>
          <p className="mt-2 text-xl font-bold text-brand-navy">
            {user.is_active ? 'Activa' : 'Inactiva'}
          </p>
        </div>

        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Verificación 2FA
          </p>
          <p className="mt-2 text-xl font-bold text-brand-navy">
            {user.two_factor_enabled ? 'Activa' : 'Estándar'}
          </p>
        </div>

        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Fecha de Registro
          </p>
          <p className="mt-2 text-base font-bold text-brand-navy">
            {formatDate(user.created_at)}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-brand-navy">Módulos Disponibles</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl border border-brand-border bg-white p-5 shadow-sm transition hover:border-brand-blue hover:shadow-md"
            >
              <h3 className="text-sm font-bold text-brand-navy group-hover:text-brand-blue">
                {item.label}
              </h3>
              <p className="mt-1 text-xs text-brand-muted">{item.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function RoleOverview(props: RoleOverviewProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-36 w-full animate-pulse rounded-2xl bg-brand-navy/10" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="h-24 animate-pulse rounded-2xl border border-brand-border bg-white" />
            <div className="h-24 animate-pulse rounded-2xl border border-brand-border bg-white" />
            <div className="h-24 animate-pulse rounded-2xl border border-brand-border bg-white" />
          </div>
        </div>
      }
    >
      <RoleOverviewContent {...props} />
    </Suspense>
  );
}