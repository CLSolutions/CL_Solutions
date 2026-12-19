import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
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
}

async function AdminDashboardContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');
  if (session.role !== 'ADMIN') redirect(session.dashboardPath);

  const sql = neon(process.env.DATABASE_URL!);

  const [profileRows, rolesRows, usersRows] = await Promise.all([
    sql`
      SELECT nombre, apellido, email, tipo_documento, documento
      FROM users
      WHERE id = ${session.sub}
      LIMIT 1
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
      LIMIT 100
    `,
  ]);

  const adminProfile = profileRows[0] as ProfileRow | undefined;
  if (!adminProfile) redirect('/login');

  const allRoles = rolesRows as RoleOption[];
  const employeeRoles = allRoles.filter((r) => r.code !== 'CLIENTE');
  const users = usersRows as UserRow[];

  return (
    <>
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

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        <ProfileEditor initialProfile={adminProfile} canEditDocument={true} />

        <AdminUsersPanel
          initialUsers={users}
          roles={employeeRoles}
          allRoles={allRoles}
          currentAdminId={String(session.sub)}
        />
      </main>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-brand-surface">
      <div className="h-[73px] w-full bg-brand-navy" />
      <div className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        <div className="h-56 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
        <div className="h-48 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="min-h-screen bg-brand-surface text-brand-navy">
      <Suspense fallback={<DashboardSkeleton />}>
        <AdminDashboardContent />
      </Suspense>
    </div>
  );
}