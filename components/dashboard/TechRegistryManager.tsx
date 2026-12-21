'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Server,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';

type SystemType = 'API' | 'BD' | 'INFRA' | 'SEGURIDAD' | 'APP' | 'INTEGRACION';
type Criticality = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
type HealthStatus = 'ESTABLE' | 'DEGRADADO' | 'CAIDO' | 'MANTENIMIENTO';

interface TechRegistryRow {
  id: string;
  system_name: string;
  system_type: SystemType;
  stack: string | null;
  criticality: Criticality;
  health_status: HealthStatus;
  last_review_date: string | null;
  owner_name: string | null;
  notes: string | null;
  created_at: string;
}

const HEALTH_BADGE: Record<HealthStatus, string> = {
  ESTABLE: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  DEGRADADO: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  CAIDO: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  MANTENIMIENTO: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
};

const CRITICALITY_BADGE: Record<Criticality, string> = {
  BAJA: 'bg-slate-100 text-slate-600',
  MEDIA: 'bg-blue-50 text-blue-700',
  ALTA: 'bg-amber-50 text-amber-800',
  CRITICA: 'bg-red-50 text-red-700 font-semibold',
};

function formatDate(isoDate: string | null): string {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(d);
}

export function TechRegistryManager() {
  const [systems, setSystems] = useState<TechRegistryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [healthFilter, setHealthFilter] = useState('TODOS');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [systemName, setSystemName] = useState('');
  const [systemType, setSystemType] = useState<SystemType>('APP');
  const [stack, setStack] = useState('');
  const [criticality, setCriticality] = useState<Criticality>('MEDIA');
  const [healthStatus, setHealthStatus] = useState<HealthStatus>('ESTABLE');
  const [lastReviewDate, setLastReviewDate] = useState('');
  const [notes, setNotes] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/cto/architecture');
      if (!res.ok) throw new Error('Error al cargar arquitectura.');
      const data = await res.json();
      setSystems(data.items ?? []);
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar el registro de arquitectura.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const res = await fetch('/api/cto/architecture');
        if (!res.ok) throw new Error('Error al cargar arquitectura.');
        const data = await res.json();
        if (!cancelled) {
          setSystems(data.items ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: 'error', text: 'Error al cargar el registro de arquitectura.' });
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

  const filteredSystems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return systems.filter((s) => {
      if (healthFilter !== 'TODOS' && s.health_status !== healthFilter) return false;
      if (!q) return true;
      return [s.system_name, s.system_type, s.stack, s.owner_name, s.notes]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q));
    });
  }, [systems, search, healthFilter]);

  const metrics = useMemo(() => {
    const total = systems.length;
    const stable = systems.filter((s) => s.health_status === 'ESTABLE').length;
    const degraded = systems.filter(
      (s) => s.health_status === 'DEGRADADO' || s.health_status === 'CAIDO'
    ).length;
    const critical = systems.filter((s) => s.criticality === 'CRITICA').length;
    return { total, stable, degraded, critical };
  }, [systems]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/cto/architecture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_name: systemName,
          system_type: systemType,
          stack: stack || null,
          criticality,
          health_status: healthStatus,
          last_review_date: lastReviewDate || null,
          notes: notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo registrar el sistema.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Sistema "${data.item.system_name}" registrado.` });
      setSystemName('');
      setSystemType('APP');
      setStack('');
      setCriticality('MEDIA');
      setHealthStatus('ESTABLE');
      setLastReviewDate('');
      setNotes('');
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleHealthChange(id: string, nextHealth: HealthStatus) {
    setFeedback(null);
    try {
      const res = await fetch('/api/cto/architecture', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, health_status: nextHealth }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar el estado.' });
        return;
      }
      setSystems((prev) =>
        prev.map((s) => (s.id === id ? { ...s, health_status: nextHealth } : s))
      );
      setFeedback({ type: 'ok', text: 'Estado de salud actualizado.' });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Arquitectura e Infraestructura
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Inventario técnico de APIs, bases de datos, servidores, seguridad y estado de salud operativa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-blue"
          >
            {showForm ? <X className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
            {showForm ? 'Cerrar formulario' : 'Nuevo sistema'}
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">Total Sistemas</p>
          <p className="mt-2 text-3xl font-bold text-brand-navy">{metrics.total}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">Estables</p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{metrics.stable}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">Degradados / Caídos</p>
          <p className={`mt-2 text-3xl font-bold ${metrics.degraded > 0 ? 'text-red-600' : 'text-brand-navy'}`}>
            {metrics.degraded}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">Criticidad Máxima</p>
          <p className="mt-2 text-3xl font-bold text-amber-700">{metrics.critical}</p>
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="font-medium">{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Cerrar mensaje">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3"
        >
          <h2 className="md:col-span-2 lg:col-span-3 text-base font-bold text-brand-navy">
            Registrar Componente / Sistema
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Nombre del sistema *</label>
            <input
              type="text"
              required
              placeholder="Ej: API Facturación, Neon Postgres"
              value={systemName}
              onChange={(e) => setSystemName(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Tipo</label>
            <select
              value={systemType}
              onChange={(e) => setSystemType(e.target.value as SystemType)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="API">API</option>
              <option value="BD">Base de Datos</option>
              <option value="INFRA">Infraestructura</option>
              <option value="SEGURIDAD">Seguridad</option>
              <option value="APP">Aplicación</option>
              <option value="INTEGRACION">Integración</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Stack tecnológico</label>
            <input
              type="text"
              placeholder="Ej: Next.js, PostgreSQL, Vercel"
              value={stack}
              onChange={(e) => setStack(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Criticidad</label>
              <select
                value={criticality}
                onChange={(e) => setCriticality(e.target.value as Criticality)}
                className="w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy"
              >
                <option value="BAJA">Baja</option>
                <option value="MEDIA">Media</option>
                <option value="ALTA">Alta</option>
                <option value="CRITICA">Crítica</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Salud</label>
              <select
                value={healthStatus}
                onChange={(e) => setHealthStatus(e.target.value as HealthStatus)}
                className="w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy"
              >
                <option value="ESTABLE">Estable</option>
                <option value="DEGRADADO">Degradado</option>
                <option value="CAIDO">Caído</option>
                <option value="MANTENIMIENTO">Mantenimiento</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Última revisión</label>
            <input
              type="date"
              value={lastReviewDate}
              onChange={(e) => setLastReviewDate(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Notas técnicas</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="flex justify-end md:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-blue disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Guardar sistema
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-brand-muted" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por sistema, tipo o stack..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <select
          value={healthFilter}
          onChange={(e) => setHealthFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="ESTABLE">Estable</option>
          <option value="DEGRADADO">Degradado</option>
          <option value="CAIDO">Caído</option>
          <option value="MANTENIMIENTO">Mantenimiento</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando registro técnico...
            </div>
          ) : filteredSystems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-brand-muted">
              <Server className="h-6 w-6 opacity-50" aria-hidden="true" />
              <p>No hay sistemas registrados con el filtro actual.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Sistema</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Stack</th>
                  <th className="px-4 py-3">Criticidad</th>
                  <th className="px-4 py-3">Revisión</th>
                  <th className="px-4 py-3">Salud</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredSystems.map((s) => (
                  <tr key={s.id} className="hover:bg-brand-surface/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand-navy">{s.system_name}</p>
                      <p className="text-xs text-brand-muted">{s.owner_name ?? 'Sin responsable'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-brand-navy">{s.system_type}</td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{s.stack ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] ${CRITICALITY_BADGE[s.criticality] ?? ''}`}>
                        {s.criticality}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{formatDate(s.last_review_date)}</td>
                    <td className="px-4 py-3">
                      <select
                        value={s.health_status}
                        onChange={(e) =>
                          void handleHealthChange(s.id, e.target.value as HealthStatus)
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${HEALTH_BADGE[s.health_status] ?? ''}`}
                      >
                        <option value="ESTABLE">ESTABLE</option>
                        <option value="DEGRADADO">DEGRADADO</option>
                        <option value="CAIDO">CAIDO</option>
                        <option value="MANTENIMIENTO">MANTENIMIENTO</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}