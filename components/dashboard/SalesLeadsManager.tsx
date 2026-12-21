'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Mail,
} from 'lucide-react';

type LeadStage =
  | 'PROSPECTO'
  | 'CONTACTADO'
  | 'COTIZADO'
  | 'NEGOCIACION'
  | 'GANADO'
  | 'PERDIDO';

interface LeadRow {
  id: string;
  owner_id: string | null;
  owner_name: string | null;
  company_name: string;
  contact_email: string;
  stage: LeadStage;
  estimated_value: string | number;
  created_at: string;
  updated_at: string;
}

const STAGE_BADGE: Record<LeadStage, string> = {
  PROSPECTO: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  CONTACTADO: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  COTIZADO: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
  NEGOCIACION: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  GANADO: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  PERDIDO: 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

function formatCurrency(val: string | number): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '$0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(n);
}

function formatDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(d);
}

export function SalesLeadsManager() {
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('TODOS');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [companyName, setCompanyName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [stage, setStage] = useState<LeadStage>('PROSPECTO');
  const [estimatedValue, setEstimatedValue] = useState('0');

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leads');
      if (!res.ok) throw new Error('Error al cargar prospectos.');
      const data = await res.json();
      setLeads(data.items ?? []);
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar los prospectos del servidor.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const res = await fetch('/api/leads');
        if (!res.ok) throw new Error('Error al cargar prospectos.');
        const data = await res.json();
        if (!cancelled) {
          setLeads(data.items ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: 'error', text: 'Error al cargar los prospectos del servidor.' });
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

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (stageFilter !== 'TODOS' && l.stage !== stageFilter) return false;
      if (!q) return true;
      return [l.company_name, l.contact_email, l.owner_name, l.stage]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q));
    });
  }, [leads, search, stageFilter]);

  const metrics = useMemo(() => {
    let activePipeline = 0;
    let wonValue = 0;
    let wonCount = 0;

    for (const l of leads) {
      const v = Number(l.estimated_value ?? 0);
      if (l.stage === 'GANADO') {
        wonCount += 1;
        wonValue += Number.isFinite(v) ? v : 0;
      } else if (l.stage !== 'PERDIDO') {
        activePipeline += Number.isFinite(v) ? v : 0;
      }
    }

    return { activePipeline, wonValue, wonCount };
  }, [leads]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName,
          contact_email: contactEmail,
          stage,
          estimated_value: Number(estimatedValue || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo crear el prospecto.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Prospecto "${data.item.company_name}" registrado.` });
      setCompanyName('');
      setContactEmail('');
      setStage('PROSPECTO');
      setEstimatedValue('0');
      setShowForm(false);
      await loadLeads();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStageChange(id: string, nextStage: LeadStage) {
    setFeedback(null);
    try {
      const res = await fetch('/api/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, stage: nextStage }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar la etapa.' });
        return;
      }
      setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage: nextStage } : l)));
      setFeedback({ type: 'ok', text: 'Etapa comercial actualizada.' });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Clientes y Prospectos
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Seguimiento del pipeline comercial y oportunidades activas de CL Solutions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadLeads()}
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
            {showForm ? 'Cerrar formulario' : 'Nuevo prospecto'}
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Total Prospectos
          </p>
          <p className="mt-2 text-3xl font-bold text-brand-navy">{leads.length}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Pipeline Activo
          </p>
          <p className="mt-2 text-2xl font-bold text-brand-navy">
            {formatCurrency(metrics.activePipeline)}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Cierres Ganados ({metrics.wonCount})
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {formatCurrency(metrics.wonValue)}
          </p>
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
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-4"
        >
          <h2 className="md:col-span-2 lg:col-span-4 text-base font-bold text-brand-navy">
            Registrar Prospecto / Oportunidad
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Empresa *</label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Correo de contacto *</label>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Etapa</label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as LeadStage)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="PROSPECTO">Prospecto</option>
              <option value="CONTACTADO">Contactado</option>
              <option value="COTIZADO">Cotizado</option>
              <option value="NEGOCIACION">Negociación</option>
              <option value="GANADO">Ganado</option>
              <option value="PERDIDO">Perdido</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Valor estimado (COP)</label>
            <input
              type="number"
              min={0}
              value={estimatedValue}
              onChange={(e) => setEstimatedValue(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="flex justify-end md:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-blue disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Guardar prospecto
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
            placeholder="Buscar por empresa, correo o ejecutivo..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
        >
          <option value="TODOS">Todas las etapas</option>
          <option value="PROSPECTO">Prospecto</option>
          <option value="CONTACTADO">Contactado</option>
          <option value="COTIZADO">Cotizado</option>
          <option value="NEGOCIACION">Negociación</option>
          <option value="GANADO">Ganado</option>
          <option value="PERDIDO">Perdido</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando prospectos...
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-brand-muted">
              <Briefcase className="h-6 w-6 opacity-50" aria-hidden="true" />
              <p>No hay prospectos registrados con el filtro actual.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Empresa</th>
                  <th className="px-4 py-3">Contacto</th>
                  <th className="px-4 py-3">Responsable</th>
                  <th className="px-4 py-3">Valor estimado</th>
                  <th className="px-4 py-3">Etapa</th>
                  <th className="px-4 py-3">Alta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredLeads.map((l) => (
                  <tr key={l.id} className="hover:bg-brand-surface/40">
                    <td className="px-4 py-3 font-medium text-brand-navy">{l.company_name}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-xs text-brand-muted">
                        <Mail className="h-3 w-3" aria-hidden="true" />
                        {l.contact_email}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{l.owner_name ?? '—'}</td>
                    <td className="px-4 py-3 font-medium text-brand-navy">
                      {formatCurrency(l.estimated_value)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={l.stage}
                        onChange={(e) => void handleStageChange(l.id, e.target.value as LeadStage)}
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STAGE_BADGE[l.stage] ?? ''}`}
                      >
                        <option value="PROSPECTO">PROSPECTO</option>
                        <option value="CONTACTADO">CONTACTADO</option>
                        <option value="COTIZADO">COTIZADO</option>
                        <option value="NEGOCIACION">NEGOCIACION</option>
                        <option value="GANADO">GANADO</option>
                        <option value="PERDIDO">PERDIDO</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{formatDate(l.created_at)}</td>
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