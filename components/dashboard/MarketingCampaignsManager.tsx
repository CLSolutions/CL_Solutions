'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Megaphone,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';

type CampaignChannel = 'EMAIL' | 'REDES' | 'WEB' | 'EVENTO' | 'PAUTA' | 'OTRO';
type CampaignStatus = 'BORRADOR' | 'ACTIVA' | 'PAUSADA' | 'FINALIZADA';

interface CampaignRow {
  id: string;
  name: string;
  channel: CampaignChannel;
  objective: string | null;
  budget: string | number;
  spent: string | number;
  leads_generated: number;
  status: CampaignStatus;
  start_date: string | null;
  end_date: string | null;
  owner_name: string | null;
  created_at: string;
}

const STATUS_BADGE: Record<CampaignStatus, string> = {
  BORRADOR: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  ACTIVA: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  PAUSADA: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  FINALIZADA: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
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

export function MarketingCampaignsManager() {
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [name, setName] = useState('');
  const [channel, setChannel] = useState<CampaignChannel>('REDES');
  const [objective, setObjective] = useState('');
  const [budget, setBudget] = useState('0');
  const [spent, setSpent] = useState('0');
  const [leadsGenerated, setLeadsGenerated] = useState('0');
  const [status, setStatus] = useState<CampaignStatus>('BORRADOR');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/marketing/campaigns');
      if (!res.ok) throw new Error('Error al cargar campañas.');
      const data = await res.json();
      setCampaigns(data.items ?? []);
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar las campañas del servidor.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const res = await fetch('/api/marketing/campaigns');
        if (!res.ok) throw new Error('Error al cargar campañas.');
        const data = await res.json();
        if (!cancelled) {
          setCampaigns(data.items ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: 'error', text: 'Error al cargar las campañas del servidor.' });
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

  const filteredCampaigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (statusFilter !== 'TODOS' && c.status !== statusFilter) return false;
      if (!q) return true;
      return [c.name, c.channel, c.objective, c.owner_name]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q));
    });
  }, [campaigns, search, statusFilter]);

  const metrics = useMemo(() => {
    let totalBudget = 0;
    let totalSpent = 0;
    let totalLeads = 0;

    for (const c of campaigns) {
      totalBudget += Number(c.budget ?? 0);
      totalSpent += Number(c.spent ?? 0);
      totalLeads += Number(c.leads_generated ?? 0);
    }

    const avgCpl = totalLeads > 0 ? totalSpent / totalLeads : 0;
    return { totalBudget, totalSpent, totalLeads, avgCpl };
  }, [campaigns]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/marketing/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          channel,
          objective: objective || null,
          budget: Number(budget || 0),
          spent: Number(spent || 0),
          leads_generated: Number(leadsGenerated || 0),
          status,
          start_date: startDate || null,
          end_date: endDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo crear la campaña.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Campaña "${data.item.name}" registrada.` });
      setName('');
      setChannel('REDES');
      setObjective('');
      setBudget('0');
      setSpent('0');
      setLeadsGenerated('0');
      setStatus('BORRADOR');
      setStartDate('');
      setEndDate('');
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: CampaignStatus) {
    setFeedback(null);
    try {
      const res = await fetch('/api/marketing/campaigns', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar el estado.' });
        return;
      }
      setCampaigns((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: nextStatus } : c))
      );
      setFeedback({ type: 'ok', text: 'Estado de campaña actualizado.' });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Campañas y Comunicaciones
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Planificación, presupuesto, ejecución y generación de prospectos por canal.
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
            {showForm ? 'Cerrar formulario' : 'Nueva campaña'}
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Presupuesto Total
          </p>
          <p className="mt-2 text-2xl font-bold text-brand-navy">
            {formatCurrency(metrics.totalBudget)}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Inversión Ejecutada
          </p>
          <p className="mt-2 text-2xl font-bold text-brand-blue">
            {formatCurrency(metrics.totalSpent)}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Leads Generados
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{metrics.totalLeads}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            CPL Promedio
          </p>
          <p className="mt-2 text-2xl font-bold text-brand-navy">
            {metrics.totalLeads > 0 ? formatCurrency(metrics.avgCpl) : '—'}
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
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3"
        >
          <h2 className="md:col-span-2 lg:col-span-3 text-base font-bold text-brand-navy">
            Registrar Campaña
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Nombre *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Canal</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as CampaignChannel)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="REDES">Redes Sociales</option>
              <option value="EMAIL">Email Marketing</option>
              <option value="WEB">Web / SEO</option>
              <option value="PAUTA">Pauta Digital</option>
              <option value="EVENTO">Evento / Feria</option>
              <option value="OTRO">Otro</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Estado</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CampaignStatus)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="BORRADOR">Borrador</option>
              <option value="ACTIVA">Activa</option>
              <option value="PAUSADA">Pausada</option>
              <option value="FINALIZADA">Finalizada</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Presupuesto (COP)</label>
            <input
              type="number"
              min={0}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Gasto ejecutado (COP)</label>
            <input
              type="number"
              min={0}
              value={spent}
              onChange={(e) => setSpent(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Leads generados</label>
            <input
              type="number"
              min={0}
              step={1}
              value={leadsGenerated}
              onChange={(e) => setLeadsGenerated(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Fecha inicio</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Fecha fin</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Objetivo</label>
            <textarea
              rows={2}
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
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
              Guardar campaña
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
            placeholder="Buscar por nombre, canal u objetivo..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="BORRADOR">Borrador</option>
          <option value="ACTIVA">Activa</option>
          <option value="PAUSADA">Pausada</option>
          <option value="FINALIZADA">Finalizada</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando campañas...
            </div>
          ) : filteredCampaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-brand-muted">
              <Megaphone className="h-6 w-6 opacity-50" aria-hidden="true" />
              <p>No hay campañas registradas con el filtro actual.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Campaña</th>
                  <th className="px-4 py-3">Canal</th>
                  <th className="px-4 py-3">Presupuesto / Gasto</th>
                  <th className="px-4 py-3">Leads</th>
                  <th className="px-4 py-3">Vigencia</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredCampaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-brand-surface/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand-navy">{c.name}</p>
                      <p className="text-xs text-brand-muted">{c.owner_name ?? 'Sin responsable'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-brand-navy">{c.channel}</td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-brand-navy">
                        {formatCurrency(c.budget)}
                      </p>
                      <p className="text-[11px] text-brand-muted">
                        Ejec.: {formatCurrency(c.spent)}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      {c.leads_generated}
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">
                      {formatDate(c.start_date)} — {formatDate(c.end_date)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={c.status}
                        onChange={(e) =>
                          void handleStatusChange(c.id, e.target.value as CampaignStatus)
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[c.status] ?? ''}`}
                      >
                        <option value="BORRADOR">BORRADOR</option>
                        <option value="ACTIVA">ACTIVA</option>
                        <option value="PAUSADA">PAUSADA</option>
                        <option value="FINALIZADA">FINALIZADA</option>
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