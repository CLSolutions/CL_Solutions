import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

async function AdminReportsContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');
  if (session.role !== 'ADMIN') redirect(session.dashboardPath);

  const sql = neon(process.env.DATABASE_URL!);
  const [roleStats, productStats] = await Promise.all([
    sql`
      SELECT r.name AS role_name, r.code AS role_code, COUNT(ur.user_id)::int AS total
      FROM roles r
      LEFT JOIN user_roles ur ON ur.role_id = r.id
      GROUP BY r.code, r.name
      ORDER BY total DESC, r.name ASC
    `,
    sql`
      SELECT
        category,
        COUNT(*)::int AS items,
        COALESCE(SUM(stock_quantity), 0)::int AS total_units
      FROM products
      GROUP BY category
      ORDER BY items DESC
    `.catch(() => []),
  ]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="border-b border-brand-border px-6 py-4">
          <h2 className="text-base font-bold text-brand-navy">
            Distribución de Usuarios por Rol
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
              <tr>
                <th className="px-6 py-3">Rol</th>
                <th className="px-6 py-3">Código</th>
                <th className="px-6 py-3 text-right">Usuarios</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {roleStats.map((r) => (
                <tr key={String(r.role_code)}>
                  <td className="px-6 py-3 font-medium text-brand-navy">{String(r.role_name)}</td>
                  <td className="px-6 py-3 font-mono text-xs text-brand-muted">
                    {String(r.role_code)}
                  </td>
                  <td className="px-6 py-3 text-right font-bold text-brand-navy">
                    {Number(r.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="border-b border-brand-border px-6 py-4">
          <h2 className="text-base font-bold text-brand-navy">
            Resumen de Inventario por Categoría
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
              <tr>
                <th className="px-6 py-3">Categoría</th>
                <th className="px-6 py-3 text-right">Productos</th>
                <th className="px-6 py-3 text-right">Unidades</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {productStats.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-sm text-brand-muted">
                    Aún no hay productos registrados en el inventario.
                  </td>
                </tr>
              ) : (
                productStats.map((p) => (
                  <tr key={String(p.category)}>
                    <td className="px-6 py-3 font-medium text-brand-navy">{String(p.category)}</td>
                    <td className="px-6 py-3 text-right text-brand-muted">{Number(p.items)}</td>
                    <td className="px-6 py-3 text-right font-bold text-brand-navy">
                      {Number(p.total_units)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AdminManagementPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
          Gestión Administrativa y Reportes
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Informes consolidados en tiempo real de estructura de roles y existencias de
          inventario.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-72 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
        }
      >
        <AdminReportsContent />
      </Suspense>
    </div>
  );
}