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
    SELECT nombre, apellido, email, tipo_documento, documento
    FROM users
    WHERE id = ${session.sub}
    LIMIT 1
  `;

  const profile = profileRows[0] as ProfileRow | undefined;
  if (!profile) redirect('/login');

  return (
    <>
      <header className="border-b border-white/10 bg-brand-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-lg font-bold tracking-tight">CL SOLUTIONS</h1>
            <p className="text-xs text-white/75">Portal del Cliente Corporativo</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium">{session.fullName}</p>
              <p className="text-xs uppercase tracking-wider text-white/70">{session.role}</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-brand-navy">
            Bienvenido, {session.fullName}
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            Has ingresado correctamente al portal de clientes de CL Solutions.
          </p>
        </section>

        <ProfileEditor initialProfile={profile} canEditDocument={false} />

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-brand-navy">Mis Solicitudes</h3>
            <p className="mt-1 text-xs text-brand-muted">
              Consulta el estado de tus tickets y requerimientos técnicos.
            </p>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-brand-navy">Servicios Contratados</h3>
            <p className="mt-1 text-xs text-brand-muted">
              Revisa tus planes activos, licencias y cobertura de soporte.
            </p>
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-brand-navy">Soporte Directo</h3>
            <p className="mt-1 text-xs text-brand-muted">
              ¿Necesitas asistencia inmediata? Regresa al sitio principal para contactarnos.
            </p>
            <Link
              href="/"
              className="mt-3 inline-block text-xs font-semibold text-brand-accent hover:text-brand-navy"
            >
              Ir al inicio &rarr;
            </Link>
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
      <div className="mx-auto max-w-6xl space-y-6 px-6 py-10">
        <div className="h-28 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
        <div className="h-56 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="h-24 animate-pulse rounded-2xl border border-brand-border bg-white" />
          <div className="h-24 animate-pulse rounded-2xl border border-brand-border bg-white" />
          <div className="h-24 animate-pulse rounded-2xl border border-brand-border bg-white" />
        </div>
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