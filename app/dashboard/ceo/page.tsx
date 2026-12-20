import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { ProfileEditor } from '@/components/profile/ProfileEditor';

interface ProfileRow {
  nombre: string;
  apellido: string;
  email: string;
  tipo_documento: string;
  documento: string;
}

interface OrgStatsRow {
  total_users: string | number;
  active_users: string | number;
  two_factor_users: string | number;
  clients_count: string | number;
  staff_count: string | number;
}

interface RoleDistributionRow {
  code: string;
  name: string;
  requires_2fa: boolean;
  user_count: string | number;
}

interface DirectoryUserRow {
  id: string;
  full_name: string;
  email: string;
  role_code: string;
  role_name: string;
  is_active: boolean;
  two_factor_enabled: boolean;
  created_at: string;
}

function toNumber(val: string | number | undefined): number {
  const n = Number(val ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function formatDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(d);
}

async function CeoDashboardContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');

  if (session.role !== 'CEO') {
    redirect(session.dashboardPath);
  }

  const sql = neon(process.env.DATABASE_URL!);

  const [profileRows, statsRows, roleDistRows, directoryRows] = await Promise.all([
    sql`
      SELECT nombre, apellido, email, tipo_documento, documento
      FROM users
      WHERE id = ${session.sub}
      LIMIT 1
    `,
    sql`
      SELECT
        COUNT(DISTINCT u.id) AS total_users,
        COUNT(DISTINCT u.id) FILTER (WHERE u.is_active = TRUE) AS active_users,
        COUNT(DISTINCT u.id) FILTER (WHERE u.two_factor_enabled = TRUE) AS two_factor_users,
        COUNT(DISTINCT u.id) FILTER (WHERE r.code = 'CLIENTE') AS clients_count,
        COUNT(DISTINCT u.id) FILTER (WHERE r.code <> 'CLIENTE') AS staff_count
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
    `,
    sql`
      SELECT
        r.code,
        r.name,
        r.requires_2fa,
        COUNT(ur.user_id) AS user_count
      FROM roles r
      LEFT JOIN user_roles ur ON ur.role_id = r.id
      GROUP BY r.id, r.code, r.name, r.requires_2fa
      ORDER BY user_count DESC, r.name ASC
    `,
    sql`
      SELECT
        u.id,
        u.full_name,
        u.email,
        r.code AS role_code,
        r.name AS role_name,
        u.is_active,
        u.two_factor_enabled,
        u.created_at
      FROM users u
      INNER JOIN user_roles ur ON ur.user_id = u.id
      INNER JOIN roles r ON r.id = ur.role_id
      ORDER BY u.created_at DESC
      LIMIT 50
    `,
  ]);

  const profile = profileRows[0] as ProfileRow | undefined;
  if (!profile) redirect('/login');

  const stats = (statsRows[0] ?? {}) as OrgStatsRow;
  const totalUsers = toNumber(stats.total_users);
  const activeUsers = toNumber(stats.active_users);
  const twoFactorUsers = toNumber(stats.two_factor_users);
  const clientsCount = toNumber(stats.clients_count);
  const staffCount = toNumber(stats.staff_count);

  const activeRate = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;
  const twoFactorRate = totalUsers > 0 ? Math.round((twoFactorUsers / totalUsers) * 100) : 0;

  const roleDistribution = (roleDistRows as RoleDistributionRow[]).map((r) => ({
    ...r,
    count: toNumber(r.user_count),
  }));

  const directory = directoryRows as DirectoryUserRow[];

  const securityCompliantRoles = roleDistribution.filter((r) => r.requires_2fa);
  const protectedStaffCount = securityCompliantRoles.reduce((acc, r) => acc + r.count, 0);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/10 bg-brand-navy text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-sm font-black tracking-tight text-white ring-1 ring-white/20 transition hover:bg-white/20"
              aria-label="Ir al inicio"
            >
              CL
            </Link>
            <div>
              <h1 className="text-base font-bold tracking-tight">CL SOLUTIONS</h1>
              <p className="text-xs text-white/75">Centro Ejecutivo de Dirección — CEO</p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-medium text-white/80 md:flex">
            <a href="#resumen" className="transition hover:text-white">
              Resumen
            </a>
            <a href="#roles" className="transition hover:text-white">
              Estructura de Roles
            </a>
            <a href="#directorio" className="transition hover:text-white">
              Directorio
            </a>
            <a href="#perfil" className="transition hover:text-white">
              Mi Perfil
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{session.fullName}</p>
              <p className="text-[11px] uppercase tracking-wider text-white/70">
                {session.role} · 2FA Activo
              </p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-10">
        {/* Hero Ejecutivo */}
        <section
          id="resumen"
          className="overflow-hidden rounded-2xl bg-brand-navy p-6 text-white shadow-md md:p-8"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="space-y-2">
              <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/90 ring-1 ring-white/15">
                Vista Ejecutiva en Tiempo Real
              </span>
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                Bienvenido, {session.fullName}
              </h2>
              <p className="max-w-2xl text-sm text-white/75">
                Supervisión consolidada de cuentas corporativas, estructura organizacional y
                postura de seguridad 2FA en el portal de CL Solutions.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <a
                href="#directorio"
                className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
              >
                Ver directorio
              </a>
              <Link
                href="/"
                className="rounded-lg border border-white/25 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                Sitio principal
              </Link>
            </div>
          </div>
        </section>

        {/* KPIs reales desde Neon Postgres */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Usuarios Totales
            </p>
            <p className="mt-2 text-3xl font-bold text-brand-navy">{totalUsers}</p>
            <p className="mt-1 text-xs text-brand-muted">
              {staffCount} internos · {clientsCount} clientes
            </p>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Cuentas Activas
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="text-3xl font-bold text-brand-navy">{activeUsers}</p>
              <span className="text-xs font-semibold text-emerald-700">{activeRate}%</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-brand-surface">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${activeRate}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Cobertura 2FA
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="text-3xl font-bold text-brand-navy">{twoFactorUsers}</p>
              <span className="text-xs font-semibold text-brand-blue">{twoFactorRate}%</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-brand-surface">
              <div
                className="h-full rounded-full bg-brand-blue"
                style={{ width: `${twoFactorRate}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Roles Protegidos (2FA)
            </p>
            <p className="mt-2 text-3xl font-bold text-brand-navy">
              {securityCompliantRoles.length}
            </p>
            <p className="mt-1 text-xs text-brand-muted">
              {protectedStaffCount} usuarios bajo política estricta
            </p>
          </div>
        </section>

        {/* Distribución por Roles + Estado de Seguridad */}
        <section id="roles" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm lg:col-span-2">
            <div className="flex items-center justify-between border-b border-brand-border pb-4">
              <div>
                <h3 className="text-base font-bold text-brand-navy">
                  Distribución Organizacional por Rol
                </h3>
                <p className="text-xs text-brand-muted">
                  Conteo real de cuentas asignadas y exigencia de autenticación en dos pasos.
                </p>
              </div>
              <span className="rounded-full bg-brand-surface px-3 py-1 text-xs font-semibold text-brand-navy">
                {roleDistribution.length} roles
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {roleDistribution.map((role) => {
                const pct = totalUsers > 0 ? Math.round((role.count / totalUsers) * 100) : 0;
                return (
                  <div key={role.code} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-brand-navy">{role.name}</span>
                        <span className="rounded bg-brand-surface px-1.5 py-0.5 font-mono text-[10px] text-brand-muted">
                          {role.code}
                        </span>
                        {role.requires_2fa && (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
                            2FA obligatorio
                          </span>
                        )}
                      </div>
                      <span className="font-semibold text-brand-navy">
                        {role.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-brand-surface">
                      <div
                        className={`h-full rounded-full ${
                          role.code === 'CLIENTE' ? 'bg-brand-accent' : 'bg-brand-navy'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-brand-navy">Gobernanza y Seguridad</h3>
              <p className="mt-1 text-xs text-brand-muted">
                Controles activos en la plataforma corporativa.
              </p>

              <ul className="mt-5 space-y-3 text-xs">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                  <span className="text-brand-navy">
                    <strong>Control RBAC estricto:</strong> rutas y APIs verifican rol en servidor.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                  <span className="text-brand-navy">
                    <strong>Cifrado de credenciales:</strong> contraseñas con scrypt y secretos TOTP
                    con AES-256-GCM.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                  <span className="text-brand-navy">
                    <strong>Entrega 2FA atómica:</strong> el QR se envía por Resend antes de
                    confirmar cambios de rol.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-brand-blue" />
                  <span className="text-brand-navy">
                    <strong>Modo CEO (solo lectura):</strong> la edición de documentos y roles está
                    reservada al rol ADMIN.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-6 rounded-xl bg-brand-surface p-3 text-[11px] text-brand-muted">
              ¿Necesitas modificar un rol, documento o crear una cuenta? Solicítalo desde el panel
              de <strong>ADMIN</strong>.
            </div>
          </div>
        </section>

        {/* Directorio de usuarios (Solo lectura) */}
        <section
          id="directorio"
          className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border px-6 py-4">
            <div>
              <h3 className="text-base font-bold text-brand-navy">
                Directorio Corporativo y Clientes
              </h3>
              <p className="text-xs text-brand-muted">
                Últimas {directory.length} cuentas registradas en la plataforma (vista de solo
                lectura).
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-6 py-3">Usuario</th>
                  <th className="px-6 py-3">Correo</th>
                  <th className="px-6 py-3">Rol</th>
                  <th className="px-6 py-3">Estado</th>
                  <th className="px-6 py-3">2FA</th>
                  <th className="px-6 py-3">Alta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {directory.map((u) => (
                  <tr key={u.id} className="hover:bg-brand-surface/50">
                    <td className="px-6 py-3 font-medium text-brand-navy">{u.full_name}</td>
                    <td className="px-6 py-3 text-brand-muted">{u.email}</td>
                    <td className="px-6 py-3">
                      <span className="rounded-full bg-brand-surface px-2.5 py-1 text-xs font-semibold text-brand-navy">
                        {u.role_code}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-red-50 text-red-700 ring-1 ring-red-200'
                        }`}
                      >
                        {u.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs font-medium text-brand-muted">
                      {u.two_factor_enabled ? 'Activa' : 'No'}
                    </td>
                    <td className="px-6 py-3 text-xs text-brand-muted">
                      {formatDate(u.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Perfil del CEO */}
        <section id="perfil">
          <ProfileEditor initialProfile={profile} canEditDocument={false} />
        </section>
      </main>
    </>
  );
}

function CeoDashboardSkeleton() {
  return (
    <div className="min-h-screen bg-brand-surface">
      <div className="h-[73px] w-full bg-brand-navy" />
      <div className="mx-auto max-w-7xl space-y-8 px-6 py-10">
        <div className="h-36 w-full animate-pulse rounded-2xl bg-brand-navy/10" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-28 animate-pulse rounded-2xl border border-brand-border bg-white" />
          <div className="h-28 animate-pulse rounded-2xl border border-brand-border bg-white" />
          <div className="h-28 animate-pulse rounded-2xl border border-brand-border bg-white" />
          <div className="h-28 animate-pulse rounded-2xl border border-brand-border bg-white" />
        </div>
        <div className="h-64 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
      </div>
    </div>
  );
}

export default function CeoDashboardPage() {
  return (
    <div className="min-h-screen bg-brand-surface text-brand-navy">
      <Suspense fallback={<CeoDashboardSkeleton />}>
        <CeoDashboardContent />
      </Suspense>
    </div>
  );
}