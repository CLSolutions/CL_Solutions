import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import type { RoleCode } from '@/lib/dashboard/navigation';

interface ProfileRow {
  nombre: string;
  apellido: string;
  email: string;
  tipo_documento: string;
  documento: string;
}

async function RoleProfileContent({ requiredRole }: { requiredRole: RoleCode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');
  if (session.role !== requiredRole) redirect(session.dashboardPath);

  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`
    SELECT nombre, apellido, email, tipo_documento, documento
    FROM users
    WHERE id = ${session.sub}
    LIMIT 1
  `;

  const profile = rows[0] as ProfileRow | undefined;
  if (!profile) redirect('/login');

  return (
    <ProfileEditor
      initialProfile={profile}
      canEditDocument={requiredRole === 'ADMIN'}
    />
  );
}

export function RoleProfileView({ requiredRole }: { requiredRole: RoleCode }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
          Mi Perfil
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Actualiza tu información personal de contacto y gestiona tu foto de perfil.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
        }
      >
        <RoleProfileContent requiredRole={requiredRole} />
      </Suspense>
    </div>
  );
}