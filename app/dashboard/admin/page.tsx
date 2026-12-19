import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { LogoutButton } from '@/components/auth/LogoutButton';

export default async function AdminDashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    redirect('/login');
  }

  const session = await verifySessionToken(token);
  if (!session) {
    redirect('/login');
  }

  if (session.role !== 'ADMIN') {
    redirect(session.dashboardPath);
  }

  return (
    <div className="min-h-screen bg-brand-surface text-brand-navy">
      <header className="border-b border-white/10 bg-brand-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-lg font-bold tracking-tight">CL SOLUTIONS</h1>
            <p className="text-xs text-white/75">Panel de Administración</p>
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

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-brand-navy">Bienvenido, {session.fullName}</h2>
          <p className="mt-1 text-sm text-brand-muted">
            Has iniciado sesión correctamente en el portal corporativo.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Rol activo
            </p>
            <p className="mt-2 text-lg font-bold text-brand-blue">{session.role}</p>
          </div>

          <div className="rounded-xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Seguridad 2FA
            </p>
            <p className="mt-2 text-lg font-bold text-brand-blue">Activa</p>
          </div>

          <div className="rounded-xl border border-brand-border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Ruta asignada
            </p>
            <p className="mt-2 text-lg font-bold text-brand-blue">{session.dashboardPath}</p>
          </div>
        </div>
      </main>
    </div>
  );
}