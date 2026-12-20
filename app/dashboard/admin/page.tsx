import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import { UserHeaderAvatar } from '@/components/profile/UserHeaderAvatar';
import {
  AdminUsersPanel,
  type RoleOption,
  type UserRow,
} from '@/components/admin/AdminUsersPanel';

interface ProfileRow {
  nombre: string;
  apellido: string;
  email: string;
  tipo_documento: string;
  documento: string;
  avatar_url: string | null;
}

interface AdminStatsRow {
  total_users: string | number;
  active_users: string | number;
  two_factor_users: string | number;
  clients_count: string | number;
  staff_count: string | number;
}

function toNumber(val: string | number | undefined): number {
  const n = Number(val ?? 0);
  return Number.isFinite(n) ? n : 0;
}

async function AdminDashboardContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');

  if (session.role !== 'ADMIN') {
    redirect(session.dashboardPath);
  }

  const sql = neon(process.env.DATABASE_URL!);

  const [profileRows, statsRows, roleRows, userRows] = await Promise.all([
    sql`
      SELECT nombre, apellido, email, tipo_documento, documento, avatar_url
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
      SELECT code, name, requires_2fa
      FROM roles
      ORDER BY name ASC
    `,
    sql`
      SELECT
        u.id,
        u.nombre,
        u.apellido,
        u.full_name,
        u.email,
        u.tipo_documento,
        u.documento,
        u.is_active,
        u.two_factor_enabled,
        r.code AS role_code,
        r.name AS role_name
      FROM users u
      INNER JOIN user_roles ur ON ur.user_id = u.id
      INNER JOIN roles r ON r.id = ur.role_id
      ORDER BY u.created_at DESC
    `,
  ]);

  const adminProfile = profileRows[0] as ProfileRow | undefined;
  if (!adminProfile) redirect('/login');

  const allRoles = roleRows as RoleOption[];
  const staffRoles = allRoles.filter((r) => r.code !== 'CLIENTE');

  const stats = (statsRows[0] ?? {}) as AdminStatsRow;
  const totalUsers = toNumber(stats.total_users);
  const activeUsers = toNumber(stats.active_users);
  const twoFactorUsers = toNumber(stats.two_factor_users);
  const clientsCount = toNumber(stats.clients_count);
  const staffCount = toNumber(stats.staff_count);

  const activeRate = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;
  const twoFactorRate = totalUsers > 0 ? Math.round((twoFactorUsers / totalUsers) * 100) : 0;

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
              <p className="text-xs text-white/75">Panel de Administración</p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-medium text-white/80 md:flex">
            <a href="#resumen" className="transition hover:text-white">
              Resumen
            </a>
            <a href="#usuarios" className="transition hover:text-white">
              Usuarios y Roles
            </a>
            <a href="#perfil" className="transition hover:text-white">
              Mi Perfil
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <UserHeaderAvatar
              fullName={session.fullName}
              subtitle={`${session.role} · 2FA Activo`}
              initialAvatarUrl={adminProfile.avatar_url ?? null}
            />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-10">
        {/* Hero Administrativo */}
        <section
          id="resumen"
          className="overflow-hidden rounded-2xl bg-brand-navy p-6 text-white shadow-md md:p-8"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="space-y-2">
              <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/90 ring-1 ring-white/15">
                Control Total de Plataforma
              </span>
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                Gestión de Usuarios y Roles
              </h2>
              <p className="max-w-2xl text-sm text-white/75">
                Administra cuentas corporativas y clientes, edita documentos de identidad
                y asigna roles con entrega atómica de códigos QR 2FA.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <a
                href="#usuarios"
                className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
              >
                Administrar usuarios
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

        {/* KPIs reales */}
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
              Roles Configurados
            </p>
            <p className="mt-2 text-3xl font-bold text-brand-navy">{allRoles.length}</p>
            <p className="mt-1 text-xs text-brand-muted">Disponibles para asignación</p>
          </div>
        </section>

        {/* Panel CRUD de usuarios y roles */}
        <section id="usuarios">
          <AdminUsersPanel
            initialUsers={userRows as UserRow[]}
            roles={staffRoles.length > 0 ? staffRoles : allRoles}
            allRoles={allRoles}
            currentAdminId={String(session.sub)}
          />
        </section>

        {/* Perfil propio del Administrador */}
        <section id="perfil">
          <ProfileEditor initialProfile={adminProfile} canEditDocument={true} />
        </section>
      </main>
    </>
  );
}

function AdminDashboardSkeleton() {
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
        <div className="h-80 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="min-h-screen bg-brand-surface text-brand-navy">
      <Suspense fallback={<AdminDashboardSkeleton />}>
        <AdminDashboardContent />
      </Suspense>
    </div>
  );
}