import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const ALLOWED_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'CTO'];

export async function GET() {
  const { response } = await requireApiRole(ALLOWED_ROLES);
  if (response) return response;

  try {
    const [
      salesRows,
      supportRows,
      inventoryRows,
      techRows,
      opsHrRows,
      marketingCatalogRows,
    ] = await Promise.all([
      sql`
        SELECT
          COUNT(*)::int AS total_leads,
          COUNT(*) FILTER (WHERE stage = 'GANADO')::int AS won_leads,
          COUNT(*) FILTER (WHERE stage NOT IN ('GANADO', 'PERDIDO'))::int AS active_leads,
          COALESCE(SUM(estimated_value) FILTER (WHERE stage NOT IN ('GANADO', 'PERDIDO')), 0)::numeric AS pipeline_value,
          COALESCE(SUM(estimated_value) FILTER (WHERE stage = 'GANADO'), 0)::numeric AS won_value
        FROM leads
      `,
      sql`
        SELECT
          (SELECT COUNT(*)::int FROM companies WHERE is_active = TRUE) AS active_companies,
          (SELECT COUNT(*)::int FROM assets) AS total_assets,
          (SELECT COUNT(*)::int FROM assets WHERE status = 'OPERATIVO') AS operational_assets,
          COUNT(*)::int AS total_maintenance,
          COUNT(*) FILTER (WHERE status IN ('ABIERTO', 'EN_PROGRESO'))::int AS open_maintenance,
          COALESCE(SUM(service_cost), 0)::numeric AS maintenance_revenue
        FROM maintenance_logs
      `,
      sql`
        SELECT
          COUNT(*)::int AS total_skus,
          COUNT(*) FILTER (WHERE stock_quantity <= min_stock_alert)::int AS low_stock_count,
          COALESCE(SUM(unit_price * stock_quantity), 0)::numeric AS inventory_value
        FROM products
      `,
      sql`
        SELECT
          (SELECT COUNT(*)::int FROM dev_projects) AS total_projects,
          (SELECT COUNT(*)::int FROM dev_projects WHERE status IN ('EN_DESARROLLO', 'EN_REVISION')) AS active_projects,
          (SELECT COUNT(*)::int FROM dev_projects WHERE status = 'DESPLEGADO') AS deployed_projects,
          COUNT(*)::int AS total_systems,
          COUNT(*) FILTER (WHERE health_status = 'ESTABLE')::int AS stable_systems,
          COUNT(*) FILTER (WHERE health_status IN ('DEGRADADO', 'CAIDO'))::int AS degraded_systems,
          COUNT(*) FILTER (WHERE criticality = 'CRITICA')::int AS critical_systems
        FROM tech_registry
      `,
      sql`
        SELECT
          (SELECT COUNT(*)::int FROM users WHERE is_active = TRUE) AS active_users,
          (SELECT COUNT(*)::int FROM users WHERE two_factor_enabled = TRUE) AS users_with_2fa,
          (SELECT COUNT(*)::int FROM hr_records WHERE employment_status = 'ACTIVO') AS active_staff,
          COUNT(*)::int AS total_ops_tasks,
          COUNT(*) FILTER (WHERE status = 'COMPLETADA')::int AS completed_ops_tasks,
          COUNT(*) FILTER (WHERE status = 'BLOQUEADA')::int AS blocked_ops_tasks
        FROM operations_tasks
      `,
      sql`
        SELECT
          (SELECT COUNT(*)::int FROM services WHERE is_active = TRUE) AS active_services,
          (SELECT COUNT(*)::int FROM gallery_items WHERE is_published = TRUE) AS published_gallery,
          COUNT(*)::int AS total_campaigns,
          COUNT(*) FILTER (WHERE status = 'ACTIVA')::int AS active_campaigns,
          COALESCE(SUM(budget), 0)::numeric AS total_budget,
          COALESCE(SUM(spent), 0)::numeric AS total_spent,
          COALESCE(SUM(leads_generated), 0)::int AS campaign_leads
        FROM marketing_campaigns
      `,
    ]);

    return NextResponse.json({
      generated_at: new Date().toISOString(),
      sales: salesRows[0],
      support: supportRows[0],
      inventory: inventoryRows[0],
      tech: techRows[0],
      operations: opsHrRows[0],
      marketing: marketingCatalogRows[0],
    });
  } catch (err) {
    console.error('[API_REPORTS_EXECUTIVE_GET]', err);
    return NextResponse.json(
      { error: 'Error al generar el reporte ejecutivo consolidado.' },
      { status: 500 }
    );
  }
}