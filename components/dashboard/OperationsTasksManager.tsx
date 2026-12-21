'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Workflow,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';

type OpPriority = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
type OpStatus = 'PENDIENTE' | 'EN_PROGRESO' | 'COMPLETADA' | 'BLOQUEADA';

interface OperationTaskRow {
  id: string;
  title: string;
  process_area: string;
  sla_target: string | null;
  priority: OpPriority;
  status: OpStatus;
  due_date: string | null;
  owner_name: string | null;
  observations: string | null;
  created_at: string;
}

const STATUS_BADGE: Record<OpStatus, string> = {
  PENDIENTE: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  EN_PROGRESO: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  COMPLETADA: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  BLOQUEADA: 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

const PRIORITY_BADGE: Record<OpPriority, string> = {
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

export function OperationsTasksManager() {
  const [tasks, setTasks] = useState<OperationTaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [title, setTitle] = useState('');
  const [processArea, setProcessArea] = useState('');
  const [slaTarget, setSlaTarget] = useState('');
  const [priority, setPriority] = useState<OpPriority>('MEDIA');
  const [status, setStatus] = useState<OpStatus>('PENDIENTE');
  const [dueDate, setDueDate] = useState('');
  const [observations, setObservations] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/coo/operations');
      if (!res.ok) throw new Error('Error al cargar operaciones.');
      const data = await res.json();
      setTasks(data.items ?? []);
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar las tareas operativas.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const res = await fetch('/api/coo/operations');
        if (!res.ok) throw new Error('Error al cargar operaciones.');
        const data = await res.json();
        if (!cancelled) {
          setTasks(data.items ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: 'error', text: 'Error al cargar las tareas operativas.' });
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

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'TODOS' && t.status !== statusFilter) return false;
      if (!q) return true;
      return [t.title, t.process_area, t.sla_target, t.owner_name, t.observations]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q));
    });
  }, [tasks, search, statusFilter]);

  const metrics = useMemo(() => {
    const total = tasks.length;
    const inProgress = tasks.filter((t) => t.status === 'EN_PROGRESO').length;
    const completed = tasks.filter((t) => t.status === 'COMPLETADA').length;
    const blocked = tasks.filter((t) => t.status === 'BLOQUEADA').length;
    return { total, inProgress, completed, blocked };
  }, [tasks]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/coo/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          process_area: processArea,
          sla_target: slaTarget || null,
          priority,
          status,
          due_date: dueDate || null,
          observations: observations || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo crear la tarea.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Proceso "${data.item.title}" registrado.` });
      setTitle('');
      setProcessArea('');
      setSlaTarget('');
      setPriority('MEDIA');
      setStatus('PENDIENTE');
      setDueDate('');
      setObservations('');
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: OpStatus) {
    setFeedback(null);
    try {
      const res = await fetch('/api/coo/operations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar el estado.' });
        return;
      }
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t))
      );
      setFeedback({ type: 'ok', text: 'Estado actualizado.' });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Operaciones y SLAs
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Seguimiento de procesos internos, compromisos de nivel de servicio y bloqueos operativos.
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
            {showForm ? 'Cerrar formulario' : 'Nuevo proceso'}
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">Total</p>
          <p className="mt-2 text-3xl font-bold text-brand-navy">{metrics.total}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">En Progreso</p>
          <p className="mt-2 text-3xl font-bold text-brand-blue">{metrics.inProgress}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">Completadas</p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{metrics.completed}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">Bloqueadas</p>
          <p className="mt-2 text-3xl font-bold text-red-600">{metrics.blocked}</p>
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
            Registrar Proceso / Tarea Operativa
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Título *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Área de proceso *</label>
            <input
              type="text"
              required
              placeholder="Ej: Soporte, Logística, Facturación"
              value={processArea}
              onChange={(e) => setProcessArea(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">SLA Objetivo</label>
            <input
              type="text"
              placeholder="Ej: < 4 horas hábiles"
              value={slaTarget}
              onChange={(e) => setSlaTarget(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Prioridad</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as OpPriority)}
                className="w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy"
              >
                <option value="BAJA">Baja</option>
                <option value="MEDIA">Media</option>
                <option value="ALTA">Alta</option>
                <option value="CRITICA">Crítica</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Estado</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OpStatus)}
                className="w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy"
              >
                <option value="PENDIENTE">Pendiente</option>
                <option value="EN_PROGRESO">En progreso</option>
                <option value="COMPLETADA">Completada</option>
                <option value="BLOQUEADA">Bloqueada</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Fecha compromiso</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Observaciones</label>
            <textarea
              rows={2}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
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
              Guardar proceso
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
            placeholder="Buscar por título, área o SLA..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="PENDIENTE">Pendiente</option>
          <option value="EN_PROGRESO">En progreso</option>
          <option value="COMPLETADA">Completada</option>
          <option value="BLOQUEADA">Bloqueada</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando operaciones...
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-brand-muted">
              <Workflow className="h-6 w-6 opacity-50" aria-hidden="true" />
              <p>No hay procesos operativos registrados.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Proceso / Tarea</th>
                  <th className="px-4 py-3">Área</th>
                  <th className="px-4 py-3">SLA</th>
                  <th className="px-4 py-3">Prioridad</th>
                  <th className="px-4 py-3">Compromiso</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredTasks.map((t) => (
                  <tr key={t.id} className="hover:bg-brand-surface/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand-navy">{t.title}</p>
                      <p className="text-xs text-brand-muted">{t.owner_name ?? 'Sin responsable'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-navy">{t.process_area}</td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{t.sla_target ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] ${PRIORITY_BADGE[t.priority] ?? ''}`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{formatDate(t.due_date)}</td>
                    <td className="px-4 py-3">
                      <select
                        value={t.status}
                        onChange={(e) =>
                          void handleStatusChange(t.id, e.target.value as OpStatus)
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[t.status] ?? ''}`}
                      >
                        <option value="PENDIENTE">PENDIENTE</option>
                        <option value="EN_PROGRESO">EN_PROGRESO</option>
                        <option value="COMPLETADA">COMPLETADA</option>
                        <option value="BLOQUEADA">BLOQUEADA</option>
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