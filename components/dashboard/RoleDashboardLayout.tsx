import { Suspense, type ReactNode } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import {
  ROLE_LABELS,
  ROLE_NAVIGATION,
  type RoleCode,
} from '@/lib/dashboard/navigation';

interface RoleDashboardLayoutProps {
  requiredRole: RoleCode;
  children: ReactNode;
}

async function RoleLayoutContent({
  requiredRole,
  children,
}: RoleDashboardLayoutProps) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');

  if (session.role !== requiredRole) {
    redirect(session.dashboardPath);
  }

  let avatarUrl: string | null = null;
  try {
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      SELECT avatar_url
      FROM users
      WHERE id = ${session.sub}
      LIMIT 1
    `;
    avatarUrl = (rows[0]?.avatar_url as string | null) ?? null;
  } catch (err) {
    console.error(`[${requiredRole}_LAYOUT_AVATAR_ERROR]`, err);
  }

  return (
    <DashboardShell
      roleCode={requiredRole}
      roleLabel={ROLE_LABELS[requiredRole]}
      fullName={session.fullName}
      avatarUrl={avatarUrl}
      navItems={ROLE_NAVIGATION[requiredRole]}
    >
      {children}
    </DashboardShell>
  );
}

function RoleLayoutFallback() {
  return (
    <div className="flex min-h-screen flex-col bg-brand-surface">
      <div className="h-[88px] w-full bg-brand-navy" />
      <div className="flex flex-1">
        <div className="hidden w-64 border-r border-brand-border bg-white lg:block" />
        <div className="flex-1 p-8">
          <div className="h-64 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
        </div>
      </div>
    </div>
  );
}

export function RoleDashboardLayout({
  requiredRole,
  children,
}: RoleDashboardLayoutProps) {
  return (
    <Suspense fallback={<RoleLayoutFallback />}>
      <RoleLayoutContent requiredRole={requiredRole}>
        {children}
      </RoleLayoutContent>
    </Suspense>
  );
}