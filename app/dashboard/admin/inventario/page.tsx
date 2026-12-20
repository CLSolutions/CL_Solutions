import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import {
  InventoryManager,
  type ProductRecord,
} from '@/components/admin/InventoryManager';

async function AdminInventoryContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) redirect('/login');

  const session = await verifySessionToken(token);
  if (!session) redirect('/login');
  if (session.role !== 'ADMIN') redirect(session.dashboardPath);

  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`
    SELECT
      id, sku, name, slug, category, description,
      unit_price, stock_quantity, min_stock_alert, status
    FROM products
    ORDER BY created_at DESC
  `.catch(() => []);

  return <InventoryManager initialProducts={rows as ProductRecord[]} />;
}

export default function AdminInventoryPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
          Gestión de Inventario y Productos
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Administra el catálogo corporativo, controla existencias y recibe alertas de
          stock mínimo.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-72 w-full animate-pulse rounded-2xl border border-brand-border bg-white" />
        }
      >
        <AdminInventoryContent />
      </Suspense>
    </div>
  );
}