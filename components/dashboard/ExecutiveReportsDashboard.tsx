'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  RefreshCw,
  Loader2,
  AlertCircle,
  TrendingUp,
  Wrench,
  Package,
  Server,
  Users,
  Megaphone,
} from 'lucide-react';

interface ExecutiveReportPayload {
  generated_at: string;
  sales: {
    total_leads: number;
    won_leads: number;
    active_leads: number;
    pipeline_value: string | number;
    won_value: string | number;
  };
  support: {
    active_companies: number;
    total_assets: number;
    operational_assets: number;
    total_maintenance: number;
    open_maintenance: number;
    maintenance_revenue: string | number;
  };
  inventory: {
    total_skus: number;
    low_stock_count: number;
    inventory_value: string | number;
  };
  tech: {
    total_projects: number;
    active_projects: number;
    deployed_projects: number;
    total_systems: number;
    stable_systems: number;
    degraded_systems: number;
    critical_systems: number;
  };
  operations: {
    active_users: number;
    users_with_2fa: number;
    active_staff: number;
    total_ops_tasks: number;
    completed_ops_tasks: number;
    blocked_ops_tasks: number;
  };
  marketing: {
    active_services: number;
    published_gallery: number;
    total_campaigns: number;
    active_campaigns: number;
    total_budget: string | number;
    total_spent: string | number;
    campaign_leads: number;
  };
}

function formatCurrency(val: string | number): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '$0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(n);
}

function pct(part: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}

function ProgressBar({
  label,
  value,
  max,
  colorClass,
}: {
  label: string;
  value: number;
  max: number;
  colorClass: string;
}) {
  const percent = pct(value, max);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-brand-muted">{label}</span>
        <span className="font-semibold text-brand-navy">
          {value} / {max} ({percent}%)
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-brand-surface">
        <div
          className={`h-full rounded-full transition-all ${colorClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function ExecutiveReportsDashboard() {
  const [data, setData] = useState<ExecutiveReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/reports/executive');
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? 'No se pudo cargar el reporte consolidado.');
        return;
      }
      setData(json as ExecutiveReportPayload);
    } catch {
      setError('Error de conexión al consultar los indicadores ejecutivos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const res = await fetch('/api/reports/executive');
        const json = await res.json();
        if (!res.ok) {
          if (!cancelled) {
            setError(json.error ?? 'No se pudo cargar el reporte consolidado.');
          }
          return;
        }
        if (!cancelled) {
          setData(json as ExecutiveReportPayload);
        }
      } catch {
        if (!cancelled) {
          setError('Error de conexión al consultar los indicadores ejecutivos.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchInitial();

    return () => {
      cancelled = true;
    };
  }, []);

  const updatedLabel = data?.generated_at
    ? new Intl.DateTimeFormat('es-CO', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(data.generated_at))
    : '—';

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Reportes Ejecutivos Consolidados
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Métricas en tiempo real de CL Solutions · Última actualización: {updatedLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadReport()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-blue disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Actualizar ahora
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-brand-border bg-white py-20 text-sm text-brand-muted">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          Calculando indicadores en tiempo real...
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Comercial */}
          <section className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-brand-navy">
              <TrendingUp className="h-5 w-5 text-brand-blue" aria-hidden="true" />
              <h2 className="text-base font-bold">Comercial y Ventas</h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-brand-muted">Pipeline Activo</p>
                <p className="mt-1 text-xl font-bold text-brand-navy">
                  {formatCurrency(data.sales.pipeline_value)}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Cierres Ganados</p>
                <p className="mt-1 text-xl font-bold text-emerald-700">
                  {formatCurrency(data.sales.won_value)}
                </p>
              </div>
            </div>
            <ProgressBar
              label="Tasa de cierre (Ganados vs Total Leads)"
              value={data.sales.won_leads}
              max={data.sales.total_leads}
              colorClass="bg-emerald-600"
            />
          </section>

          {/* Soporte y Activos */}
          <section className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-brand-navy">
              <Wrench className="h-5 w-5 text-brand-blue" aria-hidden="true" />
              <h2 className="text-base font-bold">Soporte Técnico y Activos</h2>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-brand-muted">Empresas</p>
                <p className="mt-1 text-2xl font-bold text-brand-navy">
                  {data.support.active_companies}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Abiertos</p>
                <p className="mt-1 text-2xl font-bold text-amber-600">
                  {data.support.open_maintenance}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Facturación</p>
                <p className="mt-1 text-base font-bold text-brand-navy">
                  {formatCurrency(data.support.maintenance_revenue)}
                </p>
              </div>
            </div>
            <ProgressBar
              label="Equipos ofimáticos operativos"
              value={data.support.operational_assets}
              max={data.support.total_assets}
              colorClass="bg-brand-blue"
            />
          </section>

          {/* Inventario */}
          <section className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-brand-navy">
              <Package className="h-5 w-5 text-brand-blue" aria-hidden="true" />
              <h2 className="text-base font-bold">Inventario y Productos</h2>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-brand-muted">Total SKUs</p>
                <p className="mt-1 text-2xl font-bold text-brand-navy">
                  {data.inventory.total_skus}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Stock Bajo</p>
                <p
                  className={`mt-1 text-2xl font-bold ${
                    data.inventory.low_stock_count > 0 ? 'text-amber-600' : 'text-emerald-700'
                  }`}
                >
                  {data.inventory.low_stock_count}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Valorización</p>
                <p className="mt-1 text-base font-bold text-brand-navy">
                  {formatCurrency(data.inventory.inventory_value)}
                </p>
              </div>
            </div>
          </section>

          {/* Tecnología */}
          <section className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-brand-navy">
              <Server className="h-5 w-5 text-brand-blue" aria-hidden="true" />
              <h2 className="text-base font-bold">Desarrollo e Infraestructura (CTO)</h2>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-brand-muted">Proyectos</p>
                <p className="mt-1 text-2xl font-bold text-brand-navy">
                  {data.tech.total_projects}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Degradados</p>
                <p
                  className={`mt-1 text-2xl font-bold ${
                    data.tech.degraded_systems > 0 ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {data.tech.degraded_systems}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Críticos</p>
                <p className="mt-1 text-2xl font-bold text-amber-700">
                  {data.tech.critical_systems}
                </p>
              </div>
            </div>
            <ProgressBar
              label="Sistemas en estado ESTABLE"
              value={data.tech.stable_systems}
              max={data.tech.total_systems}
              colorClass="bg-emerald-600"
            />
          </section>

          {/* Operaciones y Seguridad */}
          <section className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-brand-navy">
              <Users className="h-5 w-5 text-brand-blue" aria-hidden="true" />
              <h2 className="text-base font-bold">Operaciones, RRHH y Seguridad</h2>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-brand-muted">Usuarios Act.</p>
                <p className="mt-1 text-2xl font-bold text-brand-navy">
                  {data.operations.active_users}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Personal RRHH</p>
                <p className="mt-1 text-2xl font-bold text-brand-navy">
                  {data.operations.active_staff}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Bloqueos COO</p>
                <p
                  className={`mt-1 text-2xl font-bold ${
                    data.operations.blocked_ops_tasks > 0 ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {data.operations.blocked_ops_tasks}
                </p>
              </div>
            </div>
            <ProgressBar
              label="Cobertura de autenticación 2FA"
              value={data.operations.users_with_2fa}
              max={data.operations.active_users}
              colorClass="bg-brand-navy"
            />
            <ProgressBar
              label="Procesos COO completados"
              value={data.operations.completed_ops_tasks}
              max={data.operations.total_ops_tasks}
              colorClass="bg-emerald-600"
            />
          </section>

          {/* Marketing y Catálogo */}
          <section className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-brand-navy">
              <Megaphone className="h-5 w-5 text-brand-blue" aria-hidden="true" />
              <h2 className="text-base font-bold">Marketing y Catálogo</h2>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-brand-muted">Servicios Act.</p>
                <p className="mt-1 text-2xl font-bold text-brand-navy">
                  {data.marketing.active_services}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Galería Pub.</p>
                <p className="mt-1 text-2xl font-bold text-brand-navy">
                  {data.marketing.published_gallery}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-muted">Leads Pauta</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {data.marketing.campaign_leads}
                </p>
              </div>
            </div>
            <ProgressBar
              label="Ejecución presupuestal de campañas"
              value={Number(data.marketing.total_spent)}
              max={Number(data.marketing.total_budget)}
              colorClass="bg-brand-blue"
            />
          </section>
        </div>
      ) : null}
    </div>
  );
}