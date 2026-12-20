import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import { UserHeaderAvatar } from '@/components/profile/UserHeaderAvatar';

interface ClientProfileRow {
  nombre: string;
  apellido: string;
  email: string;
  tipo_documento: string;
  documento: string;
  avatar_url: string | null;
  is_active: boolean;
  two_factor_enabled: boolean;
  created_at: string;
  role_name: string | null;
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

async function ClienteDashboardContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');

  if (session.role !== 'CLIENTE') {
    redirect(session.dashboardPath);
  }

  const sql = neon(process.env.DATABASE_URL!);
  const profileRows = await sql`
    SELECT
      u.nombre,
      u.apellido,
      u.email,
      u.tipo_documento,
      u.documento,
      u.avatar_url,
      u.is_active,
      u.two_factor_enabled,
      u.created_at,
      r.name AS role_name
    FROM users u
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    WHERE u.id = ${session.sub}
    LIMIT 1
  `;

  const profile = profileRows[0] as ClientProfileRow | undefined;
  if (!profile) redirect('/login');

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/10 bg-brand-navy text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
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
              <p className="text-xs text-white/75">Portal de Clientes</p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-medium text-white/80 md:flex">
            <a href="#resumen" className="transition hover:text-white">
              Resumen
            </a>
            <a href="#seguridad" className="transition hover:text-white">
              Mi Cuenta
            </a>
            <a href="#perfil" className="transition hover:text-white">
              Mis Datos
            </a>
            <a href="#soporte" className="transition hover:text-white">
              Soporte
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <UserHeaderAvatar
              fullName={session.fullName}
              subtitle={session.role}
              initialAvatarUrl={profile.avatar_url ?? null}
            />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        {/* Hero */}
        <section
          id="resumen"
          className="overflow-hidden rounded-2xl bg-brand-navy p-6 text-white shadow-md md:p-8"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="space-y-2">
              <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/90 ring-1 ring-white/15">
                Cuenta Corporativa
              </span>
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                Bienvenido, {session.fullName}
              </h2>
              <p className="max-w-2xl text-sm text-white/75">
                Consulta el estado de tu cuenta, actualiza tu información de contacto y
                mantén al día tu perfil en CL Solutions.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <a
                href="#perfil"
                className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
              >
                Editar perfil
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

        {/* Tarjetas de estado real */}
        <section
          id="seguridad"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Estado de Cuenta
            </p>
            <p className="mt-2 text-xl font-bold text-brand-navy">
              {profile.is_active ? 'Activa' : 'Inactiva'}
            </p>
            <span
              className={`mt-2 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                profile.is_active
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-red-50 text-red-700 ring-1 ring-red-200'
              }`}
            >
              {profile.is_active ? 'Habilitada para acceso' : 'Contactar soporte'}
            </span>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Tipo de Acceso
            </p>
            <p className="mt-2 text-xl font-bold text-brand-navy">
              {profile.role_name ?? 'Cliente'}
            </p>
            <p className="mt-2 text-xs text-brand-muted">Rol asignado en plataforma</p>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Verificación 2FA
            </p>
            <p className="mt-2 text-xl font-bold text-brand-navy">
              {profile.two_factor_enabled ? 'Activa' : 'Estándar'}
            </p>
            <p className="mt-2 text-xs text-brand-muted">
              {profile.two_factor_enabled
                ? 'Protección adicional habilitada'
                : 'Acceso con correo y contraseña'}
            </p>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Miembro Desde
            </p>
            <p className="mt-2 text-base font-bold text-brand-navy">
              {formatDate(profile.created_at)}
            </p>
            <p className="mt-2 text-xs text-brand-muted">Fecha de registro</p>
          </div>
        </section>

        {/* Perfil del Cliente */}
        <section id="perfil">
          <ProfileEditor
            initialProfile={{
              nombre: profile.nombre,
              apellido: profile.apellido,
              email: profile.email,
              tipo_documento: profile.tipo_documento,
              documento: profile.documento,
            }}
            canEditDocument={false}
          />
        </section>

        {/* Bloque de soporte / accesos rápidos */}
        <section
          id="soporte"
          className="grid grid-cols-1 gap-6 md:grid-cols-2"
        >
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-brand-navy">
              Actualización de Documento
            </h3>
            <p className="mt-2 text-sm text-brand-muted">
              Por seguridad e integridad de facturación, la modificación de tu tipo o
              número de documento está restringida al equipo de administración.
            </p>
            <Link
              href="/contacto"
              className="mt-4 inline-flex items-center rounded-lg border border-brand-border px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
            >
              Solicitar actualización
            </Link>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-brand-navy">
              Servicios y Cotizaciones
            </h3>
            <p className="mt-2 text-sm text-brand-muted">
              Explora nuestro portafolio actualizado de soluciones tecnológicas o
              solicita una nueva cotización para tu empresa.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/servicios"
                className="rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-blue"
              >
                Ver servicios
              </Link>
              <Link
                href="/contacto"
                className="rounded-lg border border-brand-border px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
              >
                Cotizar
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

function ClienteDashboardSkeleton() {
  return (
    <div className="min-h-screen bg-brand-surface">
      <div className="h-[73px] w-full bg-brand-navy" />
      <div className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        <div className="h-36 w-full animate-pulse rounded-2xl bg-brand-navy/10" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-28 animate-pulse rounded-2xl border border-brand-border bg-white" />
          <div className="h-28 animate-pulse rounded-2xl border border-brand-border bg-white" />
          <div className="h-28 animate-pulse rounded-2xl border border-brand-border bg-white" />
          <div className="h-28 animate-pulse rounded-2xl border border-brand-border bg-white" />
        </div>
        <div className="h-56 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
      </div>
    </div>
  );
}

export default function ClienteDashboardPage() {
  return (
    <div className="min-h-screen bg-brand-surface text-brand-navy">
      <Suspense fallback={<ClienteDashboardSkeleton />}>
        <ClienteDashboardContent />
      </Suspense>
    </div>
  );
}