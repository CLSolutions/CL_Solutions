'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  UserCheck,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';

type ContractType = 'INDEFINIDO' | 'FIJO' | 'PRESTACION_SERVICIOS' | 'PASANTIA';
type EmploymentStatus = 'ACTIVO' | 'LICENCIA' | 'VACACIONES' | 'RETIRADO';

interface StaffOption {
  id: string;
  full_name: string;
  email: string;
  role_code: string | null;
}

interface HrRecordRow {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  documento: string;
  role_code: string | null;
  job_title: string;
  department: string;
  contract_type: ContractType;
  hire_date: string;
  work_location: string | null;
  emergency_contact: string | null;
  employment_status: EmploymentStatus;
  notes: string | null;
}

const STATUS_BADGE: Record<EmploymentStatus, string> = {
  ACTIVO: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  LICENCIA: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  VACACIONES: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  RETIRADO: 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

function formatDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(d);
}

export function HrRecordsManager() {
  const [records, setRecords] = useState<HrRecordRow[]>([]);
  const [staffUsers, setStaffUsers] = useState<StaffOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [userId, setUserId] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [contractType, setContractType] = useState<ContractType>('INDEFINIDO');
  const [hireDate, setHireDate] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>('ACTIVO');
  const [notes, setNotes] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/hr/records');
      if (!res.ok) throw new Error('Error al cargar personal.');
      const data = await res.json();
      setRecords(data.items ?? []);
      setStaffUsers(data.users ?? []);
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar los registros de personal.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const res = await fetch('/api/hr/records');
        if (!res.ok) throw new Error('Error al cargar personal.');
        const data = await res.json();
        if (!cancelled) {
          setRecords(data.items ?? []);
          setStaffUsers(data.users ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: 'error', text: 'Error al cargar los registros de personal.' });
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

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'TODOS' && r.employment_status !== statusFilter) return false;
      if (!q) return true;
      return [r.full_name, r.email, r.job_title, r.department, r.role_code]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q));
    });
  }, [records, search, statusFilter]);

  const metrics = useMemo(() => {
    const total = records.length;
    const active = records.filter((r) => r.employment_status === 'ACTIVO').length;
    const away = records.filter(
      (r) => r.employment_status === 'LICENCIA' || r.employment_status === 'VACACIONES'
    ).length;
    return { total, active, away };
  }, [records]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/hr/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          job_title: jobTitle,
          department,
          contract_type: contractType,
          hire_date: hireDate,
          work_location: workLocation || null,
          emergency_contact: emergencyContact || null,
          employment_status: employmentStatus,
          notes: notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo guardar la ficha.' });
        return;
      }
      setFeedback({ type: 'ok', text: 'Ficha laboral guardada correctamente.' });
      setUserId('');
      setJobTitle('');
      setDepartment('');
      setContractType('INDEFINIDO');
      setHireDate('');
      setWorkLocation('');
      setEmergencyContact('');
      setEmploymentStatus('ACTIVO');
      setNotes('');
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: EmploymentStatus) {
    setFeedback(null);
    try {
      const res = await fetch('/api/hr/records', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, employment_status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar el estado.' });
        return;
      }
      setRecords((prev) =>
        prev.map((r) => (r.id === id ? { ...r, employment_status: nextStatus } : r))
      );
      setFeedback({ type: 'ok', text: 'Estado laboral actualizado.' });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Gestión de Personal
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Control de fichas laborales, cargos, departamentos, contratos y estado de colaboradores.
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
            {showForm ? 'Cerrar formulario' : 'Asignar / Editar ficha'}
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Fichas Registradas
          </p>
          <p className="mt-2 text-3xl font-bold text-brand-navy">{metrics.total}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Personal Activo
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{metrics.active}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Licencia / Vacaciones
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{metrics.away}</p>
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
          onSubmit={handleSave}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3"
        >
          <h2 className="md:col-span-2 lg:col-span-3 text-base font-bold text-brand-navy">
            Ficha Laboral de Colaborador
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Colaborador *</label>
            <select
              required
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="">Seleccionar usuario...</option>
              {staffUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.role_code ?? 'SIN_ROL'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Cargo *</label>
            <input
              type="text"
              required
              placeholder="Ej: Ingeniero de Soporte"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Departamento / Área *</label>
            <input
              type="text"
              required
              placeholder="Ej: Tecnología, Ventas"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Tipo de contrato</label>
            <select
              value={contractType}
              onChange={(e) => setContractType(e.target.value as ContractType)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="INDEFINIDO">Indefinido</option>
              <option value="FIJO">Término fijo</option>
              <option value="PRESTACION_SERVICIOS">Prestación de servicios</option>
              <option value="PASANTIA">Pasantía</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Fecha de ingreso *</label>
            <input
              type="date"
              required
              value={hireDate}
              onChange={(e) => setHireDate(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Estado laboral</label>
            <select
              value={employmentStatus}
              onChange={(e) => setEmploymentStatus(e.target.value as EmploymentStatus)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="ACTIVO">Activo</option>
              <option value="LICENCIA">Licencia</option>
              <option value="VACACIONES">Vacaciones</option>
              <option value="RETIRADO">Retirado</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Sede / Modalidad</label>
            <input
              type="text"
              placeholder="Ej: Duitama / Remoto"
              value={workLocation}
              onChange={(e) => setWorkLocation(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Contacto de emergencia</label>
            <input
              type="text"
              placeholder="Nombre y teléfono"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Observaciones</label>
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
              Guardar ficha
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
            placeholder="Buscar por nombre, cargo o departamento..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="ACTIVO">Activo</option>
          <option value="LICENCIA">Licencia</option>
          <option value="VACACIONES">Vacaciones</option>
          <option value="RETIRADO">Retirado</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando personal...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-brand-muted">
              <UserCheck className="h-6 w-6 opacity-50" aria-hidden="true" />
              <p>No hay fichas laborales registradas todavía.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Colaborador</th>
                  <th className="px-4 py-3">Cargo / Área</th>
                  <th className="px-4 py-3">Contrato</th>
                  <th className="px-4 py-3">Ingreso</th>
                  <th className="px-4 py-3">Sede</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-brand-surface/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand-navy">{r.full_name}</p>
                      <p className="text-xs text-brand-muted">{r.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand-navy">{r.job_title}</p>
                      <p className="text-xs text-brand-muted">{r.department}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{r.contract_type}</td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{formatDate(r.hire_date)}</td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{r.work_location ?? '—'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={r.employment_status}
                        onChange={(e) =>
                          void handleStatusChange(r.id, e.target.value as EmploymentStatus)
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[r.employment_status] ?? ''}`}
                      >
                        <option value="ACTIVO">ACTIVO</option>
                        <option value="LICENCIA">LICENCIA</option>
                        <option value="VACACIONES">VACACIONES</option>
                        <option value="RETIRADO">RETIRADO</option>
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