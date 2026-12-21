'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Wrench,
  Monitor,
  Building2,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  MapPin,
} from 'lucide-react';

type TabKey = 'mantenimientos' | 'equipos' | 'empresas';

interface Company {
  id: string;
  company_type: 'EMPRESA' | 'PERSONA_NATURAL' | 'INTERNA';
  nit_or_document: string | null;
  name: string;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  address: string | null;
  city: string | null;
  is_active: boolean;
}

interface Asset {
  id: string;
  asset_tag: string;
  ownership_type: 'INTERNAL' | 'EXTERNAL';
  company_id: string | null;
  company_name: string | null;
  asset_type: 'PC' | 'LAPTOP' | 'IMPRESORA' | 'RED' | 'SERVIDOR' | 'PERIFERICO' | 'SOFTWARE' | 'OTRO';
  brand: string | null;
  model: string | null;
  serial_number: string | null;
  specs: string | null;
  location: string;
  status: 'OPERATIVO' | 'EN_MANTENIMIENTO' | 'EN_REPARACION' | 'DE_BAJA';
}

interface MaintenanceLog {
  id: string;
  maintenance_code: string;
  company_id: string | null;
  company_name: string | null;
  asset_id: string | null;
  asset_tag: string | null;
  asset_type: string | null;
  brand: string | null;
  model: string | null;
  requester_name: string;
  requester_contact: string | null;
  technician_name: string | null;
  maintenance_type: string;
  priority: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
  status: 'ABIERTO' | 'EN_PROGRESO' | 'RESUELTO' | 'CERRADO';
  service_location: string;
  problem_description: string;
  diagnosis: string | null;
  solution_applied: string | null;
  parts_used: string | null;
  service_cost: string | number;
  created_at: string;
}

const STATUS_BADGE: Record<string, string> = {
  ABIERTO: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  EN_PROGRESO: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  RESUELTO: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  CERRADO: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  OPERATIVO: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  EN_MANTENIMIENTO: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  EN_REPARACION: 'bg-orange-50 text-orange-800 ring-1 ring-orange-200',
  DE_BAJA: 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

const PRIORITY_BADGE: Record<string, string> = {
  BAJA: 'bg-slate-100 text-slate-600',
  MEDIA: 'bg-blue-50 text-blue-700',
  ALTA: 'bg-amber-50 text-amber-800',
  CRITICA: 'bg-red-50 text-red-700 font-semibold',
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

export function SupportOperationsManager() {
  const [activeTab, setActiveTab] = useState<TabKey>('mantenimientos');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Estado formulario mantenimiento
  const [mCompanyId, setMCompanyId] = useState('');
  const [mAssetId, setMAssetId] = useState('');
  const [mRequester, setMRequester] = useState('');
  const [mContact, setMContact] = useState('');
  const [mType, setMType] = useState('CORRECTIVO');
  const [mPriority, setMPriority] = useState('MEDIA');
  const [mLocation, setMLocation] = useState('');
  const [mProblem, setMProblem] = useState('');
  const [mDiagnosis, setMDiagnosis] = useState('');
  const [mSolution, setMSolution] = useState('');
  const [mParts, setMParts] = useState('');
  const [mCost, setMCost] = useState('0');

  // Estado formulario equipo
  const [aTag, setATag] = useState('');
  const [aOwnership, setAOwnership] = useState<'INTERNAL' | 'EXTERNAL'>('INTERNAL');
  const [aCompanyId, setACompanyId] = useState('');
  const [aType, setAType] = useState<Asset['asset_type']>('PC');
  const [aBrand, setABrand] = useState('');
  const [aModel, setAModel] = useState('');
  const [aSerial, setASerial] = useState('');
  const [aSpecs, setASpecs] = useState('');
  const [aLocation, setALocation] = useState('');

  // Estado formulario empresa
  const [cType, setCType] = useState<'EMPRESA' | 'PERSONA_NATURAL'>('EMPRESA');
  const [cNit, setCNit] = useState('');
  const [cName, setCName] = useState('');
  const [cContactName, setCContactName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cCity, setCCity] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, aRes, mRes] = await Promise.all([
        fetch('/api/companies'),
        fetch('/api/assets'),
        fetch('/api/maintenance'),
      ]);

      if (!cRes.ok || !aRes.ok || !mRes.ok) {
        throw new Error('No se pudieron cargar los datos de soporte.');
      }

      const [cData, aData, mData] = await Promise.all([cRes.json(), aRes.json(), mRes.json()]);
      setCompanies(cData.items ?? []);
      setAssets(aData.items ?? []);
      setLogs(mData.items ?? []);
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar la información del servidor.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialData() {
      try {
        const [cRes, aRes, mRes] = await Promise.all([
          fetch('/api/companies'),
          fetch('/api/assets'),
          fetch('/api/maintenance'),
        ]);

        if (!cRes.ok || !aRes.ok || !mRes.ok) {
          throw new Error('No se pudieron cargar los datos de soporte.');
        }

        const [cData, aData, mData] = await Promise.all([
          cRes.json(),
          aRes.json(),
          mRes.json(),
        ]);

        if (!cancelled) {
          setCompanies(cData.items ?? []);
          setAssets(aData.items ?? []);
          setLogs(mData.items ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: 'Error al cargar la información del servidor.',
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchInitialData();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredAssetsForForm = useMemo(() => {
    if (!mCompanyId) return assets;
    return assets.filter((a) => a.company_id === mCompanyId);
  }, [assets, mCompanyId]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (statusFilter !== 'TODOS' && l.status !== statusFilter) return false;
      if (!q) return true;
      return [
        l.maintenance_code,
        l.requester_name,
        l.company_name,
        l.asset_tag,
        l.asset_type,
        l.service_location,
        l.problem_description,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [logs, search, statusFilter]);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter((a) =>
      [a.asset_tag, a.asset_type, a.brand, a.model, a.serial_number, a.company_name, a.location]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [assets, search]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) =>
      [c.name, c.nit_or_document, c.contact_name, c.contact_email, c.city]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [companies, search]);

  async function handleCreateMaintenance(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: mCompanyId || null,
          asset_id: mAssetId || null,
          requester_name: mRequester,
          requester_contact: mContact || null,
          maintenance_type: mType,
          priority: mPriority,
          service_location: mLocation,
          problem_description: mProblem,
          diagnosis: mDiagnosis || null,
          solution_applied: mSolution || null,
          parts_used: mParts || null,
          service_cost: Number(mCost || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'Error al registrar el soporte.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Soporte ${data.item.maintenance_code} registrado correctamente.` });
      setMRequester('');
      setMContact('');
      setMLocation('');
      setMProblem('');
      setMDiagnosis('');
      setMSolution('');
      setMParts('');
      setMCost('0');
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar el soporte.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: MaintenanceLog['status']) {
    setFeedback(null);
    try {
      const res = await fetch('/api/maintenance', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar el estado.' });
        return;
      }
      setLogs((prev) => prev.map((l) => (l.id === id ? { ...l, status: nextStatus } : l)));
      setFeedback({ type: 'ok', text: 'Estado actualizado.' });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  async function handleCreateAsset(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          asset_tag: aTag,
          ownership_type: aOwnership,
          company_id: aCompanyId || null,
          asset_type: aType,
          brand: aBrand || null,
          model: aModel || null,
          serial_number: aSerial || null,
          specs: aSpecs || null,
          location: aLocation,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'Error al registrar el equipo.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Equipo ${data.item.asset_tag} registrado.` });
      setATag('');
      setABrand('');
      setAModel('');
      setASerial('');
      setASpecs('');
      setALocation('');
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar el equipo.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateCompany(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_type: cType,
          nit_or_document: cNit || null,
          name: cName,
          contact_name: cContactName || null,
          contact_email: cEmail || null,
          contact_phone: cPhone || null,
          address: cAddress || null,
          city: cCity || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'Error al registrar la empresa.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Empresa/cliente "${data.item.name}" registrada.` });
      setCNit('');
      setCName('');
      setCContactName('');
      setCEmail('');
      setCPhone('');
      setCAddress('');
      setCCity('');
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar la empresa.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Casos de Soporte y Mantenimientos
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Control integral de soportes técnicos, equipos ofimáticos (propios y externos) y empresas cliente.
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
            {showForm
              ? 'Cerrar formulario'
              : activeTab === 'mantenimientos'
                ? 'Nuevo soporte'
                : activeTab === 'equipos'
                  ? 'Nuevo equipo'
                  : 'Nueva empresa'}
          </button>
        </div>
      </header>

      {/* Feedback */}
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-brand-border pb-3">
        {[
          { key: 'mantenimientos' as TabKey, label: `Mantenimientos (${logs.length})`, icon: Wrench },
          { key: 'equipos' as TabKey, label: `Equipos Ofimáticos (${assets.length})`, icon: Monitor },
          { key: 'empresas' as TabKey, label: `Empresas y Clientes (${companies.length})`, icon: Building2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setShowForm(false);
                setSearch('');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'bg-white text-brand-muted border border-brand-border hover:text-brand-navy'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Formularios */}
      {showForm && activeTab === 'mantenimientos' && (
        <form
          onSubmit={handleCreateMaintenance}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3"
        >
          <h2 className="md:col-span-2 lg:col-span-3 text-base font-bold text-brand-navy">
            Registrar Soporte / Mantenimiento
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Empresa / Cliente</label>
            <select
              value={mCompanyId}
              onChange={(e) => {
                setMCompanyId(e.target.value);
                setMAssetId('');
              }}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="">Seleccionar empresa...</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Equipo (PC, Impresora, Red)</label>
            <select
              value={mAssetId}
              onChange={(e) => setMAssetId(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="">Seleccionar equipo...</option>
              {filteredAssetsForForm.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.asset_tag} — {a.asset_type} {a.brand ?? ''} {a.model ?? ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Lugar del soporte *</label>
            <input
              type="text"
              required
              placeholder="Ej: Sede Principal, Piso 2, Oficina 204"
              value={mLocation}
              onChange={(e) => setMLocation(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Solicitante *</label>
            <input
              type="text"
              required
              value={mRequester}
              onChange={(e) => setMRequester(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Contacto (Tel / Correo)</label>
            <input
              type="text"
              value={mContact}
              onChange={(e) => setMContact(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Tipo</label>
              <select
                value={mType}
                onChange={(e) => setMType(e.target.value)}
                className="w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy"
              >
                <option value="PREVENTIVO">Preventivo</option>
                <option value="CORRECTIVO">Correctivo</option>
                <option value="INSTALACION">Instalación</option>
                <option value="CONFIGURACION">Configuración</option>
                <option value="DIAGNOSTICO">Diagnóstico</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Prioridad</label>
              <select
                value={mPriority}
                onChange={(e) => setMPriority(e.target.value)}
                className="w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy"
              >
                <option value="BAJA">Baja</option>
                <option value="MEDIA">Media</option>
                <option value="ALTA">Alta</option>
                <option value="CRITICA">Crítica</option>
              </select>
            </div>
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Descripción del problema *</label>
            <textarea
              required
              rows={2}
              value={mProblem}
              onChange={(e) => setMProblem(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Diagnóstico técnico</label>
            <textarea
              rows={2}
              value={mDiagnosis}
              onChange={(e) => setMDiagnosis(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Solución aplicada</label>
            <textarea
              rows={2}
              value={mSolution}
              onChange={(e) => setMSolution(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="space-y-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Repuestos / Insumos</label>
              <input
                type="text"
                placeholder="Ej: Tóner HP 85A, SSD 512GB"
                value={mParts}
                onChange={(e) => setMParts(e.target.value)}
                className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Costo servicio (COP)</label>
              <input
                type="number"
                min={0}
                value={mCost}
                onChange={(e) => setMCost(e.target.value)}
                className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
              />
            </div>
          </div>

          <div className="flex justify-end md:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-blue disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Guardar soporte
            </button>
          </div>
        </form>
      )}

      {showForm && activeTab === 'equipos' && (
        <form
          onSubmit={handleCreateAsset}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3"
        >
          <h2 className="md:col-span-2 lg:col-span-3 text-base font-bold text-brand-navy">
            Registrar Equipo Ofimático
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Etiqueta / Código *</label>
            <input
              type="text"
              required
              placeholder="CL-PC-001"
              value={aTag}
              onChange={(e) => setATag(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Tipo de equipo</label>
            <select
              value={aType}
              onChange={(e) => setAType(e.target.value as Asset['asset_type'])}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="PC">PC de escritorio</option>
              <option value="LAPTOP">Laptop / Portátil</option>
              <option value="IMPRESORA">Impresora</option>
              <option value="RED">Equipo de Red</option>
              <option value="SERVIDOR">Servidor</option>
              <option value="PERIFERICO">Periférico</option>
              <option value="SOFTWARE">Software</option>
              <option value="OTRO">Otro</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Propiedad</label>
            <select
              value={aOwnership}
              onChange={(e) => setAOwnership(e.target.value as 'INTERNAL' | 'EXTERNAL')}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="INTERNAL">Interno (CL Solutions)</option>
              <option value="EXTERNAL">Externo (Cliente)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Empresa propietaria</label>
            <select
              value={aCompanyId}
              onChange={(e) => setACompanyId(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="">Sin asignar</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Marca</label>
            <input
              type="text"
              value={aBrand}
              onChange={(e) => setABrand(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Modelo</label>
            <input
              type="text"
              value={aModel}
              onChange={(e) => setAModel(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Número de serial</label>
            <input
              type="text"
              value={aSerial}
              onChange={(e) => setASerial(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Ubicación *</label>
            <input
              type="text"
              required
              placeholder="Oficina, piso, sede"
              value={aLocation}
              onChange={(e) => setALocation(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Especificaciones</label>
            <input
              type="text"
              placeholder="RAM, SSD, CPU, IP..."
              value={aSpecs}
              onChange={(e) => setASpecs(e.target.value)}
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
              Guardar equipo
            </button>
          </div>
        </form>
      )}

      {showForm && activeTab === 'empresas' && (
        <form
          onSubmit={handleCreateCompany}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3"
        >
          <h2 className="md:col-span-2 lg:col-span-3 text-base font-bold text-brand-navy">
            Registrar Empresa o Cliente Externo
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Tipo</label>
            <select
              value={cType}
              onChange={(e) => setCType(e.target.value as 'EMPRESA' | 'PERSONA_NATURAL')}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="EMPRESA">Empresa</option>
              <option value="PERSONA_NATURAL">Persona Natural</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">NIT / Documento</label>
            <input
              type="text"
              value={cNit}
              onChange={(e) => setCNit(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Nombre / Razón social *</label>
            <input
              type="text"
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Persona de contacto</label>
            <input
              type="text"
              value={cContactName}
              onChange={(e) => setCContactName(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Correo</label>
            <input
              type="email"
              value={cEmail}
              onChange={(e) => setCEmail(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Teléfono</label>
            <input
              type="text"
              value={cPhone}
              onChange={(e) => setCPhone(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Dirección</label>
            <input
              type="text"
              value={cAddress}
              onChange={(e) => setCAddress(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Ciudad</label>
            <input
              type="text"
              value={cCity}
              onChange={(e) => setCCity(e.target.value)}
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
              Guardar empresa
            </button>
          </div>
        </form>
      )}

      {/* Barra de búsqueda y filtro */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-brand-muted" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código, equipo, empresa o ubicación..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        {activeTab === 'mantenimientos' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="ABIERTO">Abierto</option>
            <option value="EN_PROGRESO">En progreso</option>
            <option value="RESUELTO">Resuelto</option>
            <option value="CERRADO">Cerrado</option>
          </select>
        )}
      </div>

      {/* Tablas */}
      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando registros...
            </div>
          ) : activeTab === 'mantenimientos' ? (
            filteredLogs.length === 0 ? (
              <p className="py-12 text-center text-sm text-brand-muted">
                No hay mantenimientos registrados con el filtro actual.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                  <tr>
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Equipo / Lugar</th>
                    <th className="px-4 py-3">Empresa / Solicitante</th>
                    <th className="px-4 py-3">Tipo / Prioridad</th>
                    <th className="px-4 py-3">Costo</th>
                    <th className="px-4 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {filteredLogs.map((l) => (
                    <tr key={l.id} className="hover:bg-brand-surface/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-brand-navy">
                        {l.maintenance_code}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-brand-navy">
                          {l.asset_tag ? `${l.asset_tag} (${l.asset_type})` : 'Sin equipo asociado'}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-brand-muted">
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          {l.service_location}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-brand-navy">{l.company_name ?? 'Particular'}</p>
                        <p className="text-xs text-brand-muted">{l.requester_name}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="mr-1.5 text-xs text-brand-navy">{l.maintenance_type}</span>
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] ${PRIORITY_BADGE[l.priority] ?? ''}`}>
                          {l.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-brand-navy">
                        {formatCurrency(l.service_cost)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={l.status}
                          onChange={(e) => void handleStatusChange(l.id, e.target.value as MaintenanceLog['status'])}
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[l.status] ?? ''}`}
                        >
                          <option value="ABIERTO">ABIERTO</option>
                          <option value="EN_PROGRESO">EN_PROGRESO</option>
                          <option value="RESUELTO">RESUELTO</option>
                          <option value="CERRADO">CERRADO</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : activeTab === 'equipos' ? (
            filteredAssets.length === 0 ? (
              <p className="py-12 text-center text-sm text-brand-muted">
                No hay equipos registrados todavía.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                  <tr>
                    <th className="px-4 py-3">Etiqueta</th>
                    <th className="px-4 py-3">Tipo / Marca</th>
                    <th className="px-4 py-3">Empresa</th>
                    <th className="px-4 py-3">Serial</th>
                    <th className="px-4 py-3">Ubicación</th>
                    <th className="px-4 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {filteredAssets.map((a) => (
                    <tr key={a.id} className="hover:bg-brand-surface/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-brand-navy">
                        {a.asset_tag}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-brand-navy">{a.asset_type}</p>
                        <p className="text-xs text-brand-muted">{[a.brand, a.model].filter(Boolean).join(' ') || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-brand-navy">{a.company_name ?? 'Sin asignar'}</td>
                      <td className="px-4 py-3 font-mono text-xs text-brand-muted">{a.serial_number ?? '—'}</td>
                      <td className="px-4 py-3 text-xs text-brand-muted">{a.location}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[a.status] ?? ''}`}>
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : filteredCompanies.length === 0 ? (
            <p className="py-12 text-center text-sm text-brand-muted">
              No hay empresas o clientes registrados.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Nombre / Razón social</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">NIT / Doc</th>
                  <th className="px-4 py-3">Contacto</th>
                  <th className="px-4 py-3">Ciudad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredCompanies.map((c) => (
                  <tr key={c.id} className="hover:bg-brand-surface/40">
                    <td className="px-4 py-3 font-medium text-brand-navy">{c.name}</td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{c.company_type}</td>
                    <td className="px-4 py-3 font-mono text-xs text-brand-muted">{c.nit_or_document ?? '—'}</td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-brand-navy">{c.contact_name ?? '—'}</p>
                      <p className="text-xs text-brand-muted">{c.contact_phone ?? c.contact_email ?? ''}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{c.city ?? '—'}</td>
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