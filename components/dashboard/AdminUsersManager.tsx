'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ShieldCheck,
  Pencil,
} from 'lucide-react';

interface RoleOption {
  id: string;
  code: string;
  name: string;
  requires_2fa: boolean;
}

interface AdminUserRow {
  id: string;
  nombre: string;
  apellido: string;
  full_name: string;
  email: string;
  tipo_documento: string;
  documento: string;
  is_active: boolean;
  two_factor_enabled: boolean;
  created_at: string;
  role_code: string | null;
  role_name: string | null;
  requires_2fa: boolean | null;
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

export function AdminUsersManager() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('TODOS');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Modal/panel de edición
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [eNombre, setENombre] = useState('');
  const [eApellido, setEApellido] = useState('');
  const [eEmail, setEEmail] = useState('');
  const [eTipoDoc, setETipoDoc] = useState('CC');
  const [eDocumento, setEDocumento] = useState('');
  const [eRoleCode, setERoleCode] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      if (!res.ok) throw new Error('Error al cargar usuarios.');
      const data = await res.json();
      setUsers(data.items ?? []);
      setRoles(data.roles ?? []);
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar la lista de usuarios.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const res = await fetch('/api/admin/users');
        if (!res.ok) throw new Error('Error al cargar usuarios.');
        const data = await res.json();
        if (!cancelled) {
          setUsers(data.items ?? []);
          setRoles(data.roles ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: 'error', text: 'Error al cargar la lista de usuarios.' });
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

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'TODOS' && u.role_code !== roleFilter) return false;
      if (!q) return true;
      return [u.full_name, u.email, u.documento, u.role_code, u.role_name]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q));
    });
  }, [users, search, roleFilter]);

  const metrics = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.is_active).length;
    const twoFactor = users.filter((u) => u.two_factor_enabled).length;
    return { total, active, twoFactor };
  }, [users]);

  function openEdit(u: AdminUserRow) {
    setEditing(u);
    setENombre(u.nombre);
    setEApellido(u.apellido);
    setEEmail(u.email);
    setETipoDoc(u.tipo_documento);
    setEDocumento(u.documento);
    setERoleCode(u.role_code ?? 'CLIENTE');
    setFeedback(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editing.id,
          nombre: eNombre,
          apellido: eApellido,
          email: eEmail,
          tipo_documento: eTipoDoc,
          documento: eDocumento,
          role_code: eRoleCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar el usuario.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Usuario "${eNombre} ${eApellido}" actualizado.` });
      setEditing(null);
      await loadUsers();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(u: AdminUserRow) {
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: u.id, is_active: !u.is_active }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo cambiar el estado.' });
        return;
      }
      setUsers((prev) =>
        prev.map((row) => (row.id === u.id ? { ...row, is_active: !u.is_active } : row))
      );
      setFeedback({
        type: 'ok',
        text: `Cuenta de ${u.full_name} ${!u.is_active ? 'activada' : 'desactivada'}.`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Gestión de Usuarios
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Administración de cuentas corporativas, documentos de identidad, roles RBAC y estado de acceso.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadUsers()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Actualizar
        </button>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Total Usuarios
          </p>
          <p className="mt-2 text-3xl font-bold text-brand-navy">{metrics.total}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Cuentas Activas
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{metrics.active}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Con 2FA Activo
          </p>
          <p className="mt-2 text-3xl font-bold text-brand-blue">{metrics.twoFactor}</p>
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

      {editing && (
        <form
          onSubmit={handleSaveEdit}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3"
        >
          <div className="flex items-center justify-between md:col-span-2 lg:col-span-3">
            <h2 className="text-base font-bold text-brand-navy">
              Editar usuario: {editing.full_name}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Cerrar edición"
              className="rounded-lg p-1 text-brand-muted hover:bg-brand-surface"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Nombre *</label>
            <input
              type="text"
              required
              value={eNombre}
              onChange={(e) => setENombre(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Apellido *</label>
            <input
              type="text"
              required
              value={eApellido}
              onChange={(e) => setEApellido(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Correo *</label>
            <input
              type="email"
              required
              value={eEmail}
              onChange={(e) => setEEmail(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-brand-navy">Tipo</label>
              <select
                value={eTipoDoc}
                onChange={(e) => setETipoDoc(e.target.value)}
                className="w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy"
              >
                <option value="CC">CC</option>
                <option value="CE">CE</option>
                <option value="TI">TI</option>
                <option value="PASS">PASS</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium text-brand-navy">Documento *</label>
              <input
                type="text"
                required
                value={eDocumento}
                onChange={(e) => setEDocumento(e.target.value)}
                className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Rol asignado</label>
            <select
              value={eRoleCode}
              onChange={(e) => setERoleCode(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.code}>
                  {r.name} ({r.code})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-xl border border-brand-border px-4 py-2 text-sm font-medium text-brand-navy hover:bg-brand-surface"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-5 py-2 text-sm font-semibold text-white hover:bg-brand-blue disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Guardar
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
            placeholder="Buscar por nombre, correo, documento o rol..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
        >
          <option value="TODOS">Todos los roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.code}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando usuarios...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-brand-muted">
              <Users className="h-6 w-6 opacity-50" aria-hidden="true" />
              <p>No se encontraron usuarios con el filtro actual.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">Documento</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">2FA</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Alta</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-brand-surface/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand-navy">{u.full_name}</p>
                      <p className="text-xs text-brand-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-brand-muted">
                      {u.tipo_documento} {u.documento}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-brand-surface px-2.5 py-1 text-xs font-semibold text-brand-navy">
                        {u.role_code ?? 'SIN_ROL'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.two_factor_enabled ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Activa
                        </span>
                      ) : (
                        <span className="text-xs text-brand-muted">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(u)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100'
                        }`}
                      >
                        {u.is_active ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-muted">{formatDate(u.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-brand-border px-2.5 py-1.5 text-xs font-medium text-brand-navy hover:bg-brand-surface"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Editar
                      </button>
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