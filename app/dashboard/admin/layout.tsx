import { Suspense, type ReactNode } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ROLE_LABELS, ROLE_NAVIGATION } from '@/lib/dashboard/navigation';

async function AdminLayoutContent({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');

  if (session.role !== 'ADMIN') {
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
    console.error('[ADMIN_LAYOUT_AVATAR_ERROR]', err);
  }

  return (
    <DashboardShell
      roleCode="ADMIN"
      roleLabel={ROLE_LABELS.ADMIN}
      fullName={session.fullName}
      avatarUrl={avatarUrl}
      navItems={ROLE_NAVIGATION.ADMIN}
    >
      {children}
    </DashboardShell>
  );
}

function AdminLayoutFallback() {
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

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminLayoutFallback />}>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}