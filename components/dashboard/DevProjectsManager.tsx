'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Code2,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ExternalLink,
  GitBranch,
} from 'lucide-react';

type ProjectEnv = 'DEV' | 'STAGING' | 'PROD';
type ProjectStatus =
  | 'PLANIFICADO'
  | 'EN_DESARROLLO'
  | 'EN_REVISION'
  | 'DESPLEGADO'
  | 'PAUSADO';

interface CompanyOption {
  id: string;
  name: string;
}

interface DevProjectRow {
  id: string;
  name: string;
  company_id: string | null;
  company_name: string | null;
  repository_url: string | null;
  environment: ProjectEnv;
  status: ProjectStatus;
  main_branch: string;
  current_version: string | null;
  target_date: string | null;
  lead_name: string | null;
  technical_notes: string | null;
  created_at: string;
}

const STATUS_BADGE: Record<ProjectStatus, string> = {
  PLANIFICADO: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  EN_DESARROLLO: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  EN_REVISION: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  DESPLEGADO: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  PAUSADO: 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

const ENV_BADGE: Record<ProjectEnv, string> = {
  DEV: 'bg-slate-100 text-slate-700',
  STAGING: 'bg-amber-50 text-amber-800',
  PROD: 'bg-emerald-50 text-emerald-700 font-semibold',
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

export function DevProjectsManager() {
  const [projects, setProjects] = useState<DevProjectRow[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [name, setName] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [environment, setEnvironment] = useState<ProjectEnv>('DEV');
  const [status, setStatus] = useState<ProjectStatus>('PLANIFICADO');
  const [mainBranch, setMainBranch] = useState('main');
  const [currentVersion, setCurrentVersion] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [technicalNotes, setTechnicalNotes] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        fetch('/api/dev-projects'),
        fetch('/api/companies'),
      ]);
      if (!pRes.ok) throw new Error('Error al cargar proyectos.');
      const pData = await pRes.json();
      setProjects(pData.items ?? []);
      if (cRes.ok) {
        const cData = await cRes.json();
        setCompanies(cData.items ?? []);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar los proyectos del servidor.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const [pRes, cRes] = await Promise.all([
          fetch('/api/dev-projects'),
          fetch('/api/companies'),
        ]);
        if (!pRes.ok) throw new Error('Error al cargar proyectos.');
        const pData = await pRes.json();
        if (!cancelled) {
          setProjects(pData.items ?? []);
        }
        if (cRes.ok) {
          const cData = await cRes.json();
          if (!cancelled) {
            setCompanies(cData.items ?? []);
          }
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: 'error', text: 'Error al cargar los proyectos del servidor.' });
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

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'TODOS' && p.status !== statusFilter) return false;
      if (!q) return true;
      return [p.name, p.company_name, p.lead_name, p.main_branch, p.current_version]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q));
    });
  }, [projects, search, statusFilter]);

  const metrics = useMemo(() => {
    const total = projects.length;
    const active = projects.filter((p) => p.status === 'EN_DESARROLLO' || p.status === 'EN_REVISION').length;
    const deployed = projects.filter((p) => p.status === 'DESPLEGADO').length;
    return { total, active, deployed };
  }, [projects]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/dev-projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          company_id: companyId || null,
          repository_url: repoUrl || null,
          environment,
          status,
          main_branch: mainBranch || 'main',
          current_version: currentVersion || null,
          target_date: targetDate || null,
          technical_notes: technicalNotes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo crear el proyecto.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Proyecto "${data.item.name}" registrado.` });
      setName('');
      setCompanyId('');
      setRepoUrl('');
      setEnvironment('DEV');
      setStatus('PLANIFICADO');
      setMainBranch('main');
      setCurrentVersion('');
      setTargetDate('');
      setTechnicalNotes('');
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickPatch(
    id: string,
    payload: Partial<{ status: ProjectStatus; environment: ProjectEnv }>
  ) {
    setFeedback(null);
    try {
      const res = await fetch('/api/dev-projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar.' });
        return;
      }
      setProjects((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...payload } : p))
      );
      setFeedback({ type: 'ok', text: 'Proyecto actualizado.' });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Proyectos y Repositorios
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Control de entregas de software, entornos de despliegue, ramas y versiones.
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
            {showForm ? 'Cerrar formulario' : 'Nuevo proyecto'}
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Total Proyectos
          </p>
          <p className="mt-2 text-3xl font-bold text-brand-navy">{metrics.total}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            En Curso / Revisión
          </p>
          <p className="mt-2 text-3xl font-bold text-brand-blue">{metrics.active}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Desplegados
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{metrics.deployed}</p>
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
            Registrar Proyecto de Desarrollo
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
            <label className="mb-1 block text-xs font-medium text-brand-navy">Cliente / Empresa</label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="">Interno / Sin asignar</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">URL Repositorio</label>
            <input
              type="url"
              placeholder="https://github.com/..."
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Entorno</label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as ProjectEnv)}
                className="w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy"
              >
                <option value="DEV">DEV</option>
                <option value="STAGING">STAGING</option>
                <option value="PROD">PROD</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Estado</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy"
              >
                <option value="PLANIFICADO">Planificado</option>
                <option value="EN_DESARROLLO">En desarrollo</option>
                <option value="EN_REVISION">En revisión</option>
                <option value="DESPLEGADO">Desplegado</option>
                <option value="PAUSADO">Pausado</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Rama principal</label>
              <input
                type="text"
                value={mainBranch}
                onChange={(e) => setMainBranch(e.target.value)}
                className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Versión</label>
              <input
                type="text"
                placeholder="v1.0.0"
                value={currentVersion}
                onChange={(e) => setCurrentVersion(e.target.value)}
                className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Fecha objetivo</label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Notas técnicas</label>
            <textarea
              rows={2}
              value={technicalNotes}
              onChange={(e) => setTechnicalNotes(e.target.value)}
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
              Guardar proyecto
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
            placeholder="Buscar por proyecto, cliente, rama o responsable..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="PLANIFICADO">Planificado</option>
          <option value="EN_DESARROLLO">En desarrollo</option>
          <option value="EN_REVISION">En revisión</option>
          <option value="DESPLEGADO">Desplegado</option>
          <option value="PAUSADO">Pausado</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando proyectos...
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-brand-muted">
              <Code2 className="h-6 w-6 opacity-50" aria-hidden="true" />
              <p>No hay proyectos registrados con el filtro actual.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Proyecto</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Rama / Versión</th>
                  <th className="px-4 py-3">Entorno</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Objetivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredProjects.map((p) => (
                  <tr key={p.id} className="hover:bg-brand-surface/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand-navy">{p.name}</p>
                      {p.repository_url && (
                        <a
                          href={p.repository_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1 text-xs text-brand-blue hover:underline"
                        >
                          Repositorio
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">
                      {p.company_name ?? 'Interno'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-brand-navy">
                        <GitBranch className="h-3 w-3 text-brand-muted" aria-hidden="true" />
                        {p.main_branch}
                      </span>
                      {p.current_version && (
                        <p className="font-mono text-[11px] text-brand-muted">{p.current_version}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={p.environment}
                        onChange={(e) =>
                          void handleQuickPatch(p.id, { environment: e.target.value as ProjectEnv })
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ENV_BADGE[p.environment] ?? ''}`}
                      >
                        <option value="DEV">DEV</option>
                        <option value="STAGING">STAGING</option>
                        <option value="PROD">PROD</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={p.status}
                        onChange={(e) =>
                          void handleQuickPatch(p.id, { status: e.target.value as ProjectStatus })
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[p.status] ?? ''}`}
                      >
                        <option value="PLANIFICADO">PLANIFICADO</option>
                        <option value="EN_DESARROLLO">EN_DESARROLLO</option>
                        <option value="EN_REVISION">EN_REVISION</option>
                        <option value="DESPLEGADO">DESPLEGADO</option>
                        <option value="PAUSADO">PAUSADO</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">
                      {formatDate(p.target_date)}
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