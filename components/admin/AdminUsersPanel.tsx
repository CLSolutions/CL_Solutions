'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export interface RoleOption {
  code: string;
  name: string;
  requires_2fa: boolean;
}

export interface UserRow {
  id: string;
  nombre: string;
  apellido: string;
  full_name: string;
  email: string;
  tipo_documento: string;
  documento: string;
  is_active: boolean;
  two_factor_enabled: boolean;
  role_code: string;
  role_name: string;
}

interface AdminUsersPanelProps {
  initialUsers: UserRow[];
  roles: RoleOption[];
  allRoles: RoleOption[];
  currentAdminId: string;
}

export function AdminUsersPanel({
  initialUsers,
  roles,
  allRoles,
  currentAdminId,
}: AdminUsersPanelProps) {
  const router = useRouter();
  const [users, setUsers] = useState<UserRow[]>(initialUsers);

  // Estado formulario de creación
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('CC');
  const [documento, setDocumento] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleCode, setRoleCode] = useState(roles[0]?.code ?? 'SOPORTE_TECNICO');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estado edición de roles
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [draftRoles, setDraftRoles] = useState<Record<string, string>>({});
  const [tableFeedback, setTableFeedback] = useState<string | null>(null);
  const [twoFactorResult, setTwoFactorResult] = useState<{
    email: string;
    secret: string;
    otpauthUrl: string;
  } | null>(null);

  // Estado modal de edición de datos de usuario
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editApellido, setEditApellido] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editTipoDoc, setEditTipoDoc] = useState('CC');
  const [editDocumento, setEditDocumento] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  function openEditModal(user: UserRow) {
    setEditingUser(user);
    setEditNombre(user.nombre);
    setEditApellido(user.apellido);
    setEditEmail(user.email);
    setEditTipoDoc(user.tipo_documento);
    setEditDocumento(user.documento);
    setEditError(null);
  }

  function closeEditModal() {
    setEditingUser(null);
    setEditError(null);
  }

  async function handleSaveUserEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;

    setEditError(null);
    setEditSaving(true);

    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: editNombre,
          apellido: editApellido,
          email: editEmail,
          tipoDocumento: editTipoDoc,
          documento: editDocumento,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error ?? 'No se pudo actualizar el usuario.');
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          String(u.id) === String(editingUser.id)
            ? {
                ...u,
                nombre: data.user.nombre,
                apellido: data.user.apellido,
                full_name: data.user.full_name,
                email: data.user.email,
                tipo_documento: data.user.tipo_documento,
                documento: data.user.documento,
              }
            : u
        )
      );

      setTableFeedback(`Datos de ${data.user.email} actualizados correctamente.`);
      const updatedSelf = String(editingUser.id) === String(currentAdminId);
      closeEditModal();
      if (updatedSelf) {
        router.refresh();
      }
    } catch {
      setEditError('Error de conexión al guardar los cambios.');
    } finally {
      setEditSaving(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setTwoFactorResult(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          apellido,
          tipoDocumento,
          documento,
          email,
          password,
          roleCode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se pudo crear el usuario.');
        return;
      }

      setUsers((prev) => [
        {
          ...data.user,
          nombre,
          apellido,
        },
        ...prev,
      ]);

      if (data.twoFactorSetup) {
        setTwoFactorResult({
          email: data.user.email,
          secret: data.twoFactorSetup.secret,
          otpauthUrl: data.twoFactorSetup.otpauthUrl,
        });
      }

      setNombre('');
      setApellido('');
      setDocumento('');
      setEmail('');
      setPassword('');
    } catch {
      setError('Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRoleChange(userId: string) {
    const selectedRole = draftRoles[userId];
    if (!selectedRole) return;

    setTableFeedback(null);
    setTwoFactorResult(null);
    setSavingUserId(userId);

    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleCode: selectedRole }),
      });

      const data = await res.json();
      if (!res.ok) {
        setTableFeedback(data.error ?? 'No se pudo actualizar el rol.');
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          String(u.id) === String(userId)
            ? {
                ...u,
                role_code: data.user.role_code,
                role_name: data.user.role_name,
                two_factor_enabled: data.user.two_factor_enabled,
              }
            : u
        )
      );

      setDraftRoles((prev) => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });

      if (data.twoFactorSetup) {
        setTwoFactorResult({
          email: data.user.email,
          secret: data.twoFactorSetup.secret,
          otpauthUrl: data.twoFactorSetup.otpauthUrl,
        });
      }

      setTableFeedback(`Rol de ${data.user.email} actualizado a ${data.user.role_code}.`);
    } catch {
      setTableFeedback('Error de conexión al actualizar el rol.');
    } finally {
      setSavingUserId(null);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-brand-navy">Crear cuenta de empleado</h2>
        <p className="mt-1 text-sm text-brand-muted">
          Los roles con 2FA obligatorio generarán una clave TOTP única que se mostrará una sola vez.
        </p>

        <form onSubmit={handleCreateUser} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Apellido"
            value={apellido}
            onChange={(e) => setApellido(e.target.value)}
            className="rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
          <input
            type="email"
            required
            placeholder="Correo corporativo"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />

          <div className="flex gap-2">
            <select
              value={tipoDocumento}
              onChange={(e) => setTipoDocumento(e.target.value)}
              className="w-24 rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
            >
              <option value="CC">CC</option>
              <option value="CE">CE</option>
              <option value="TI">TI</option>
              <option value="PASS">PASS</option>
            </select>
            <input
              type="text"
              required
              placeholder="Documento"
              value={documento}
              onChange={(e) => setDocumento(e.target.value)}
              className="flex-1 rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
            />
          </div>

          <input
            type="password"
            required
            minLength={8}
            placeholder="Contraseña temporal (mín. 8)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />

          <select
            value={roleCode}
            onChange={(e) => setRoleCode(e.target.value)}
            className="rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          >
            {roles.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name} {r.requires_2fa ? '(2FA)' : ''}
              </option>
            ))}
          </select>

          <div className="md:col-span-3 flex items-center justify-between gap-4">
            <div className="text-sm text-red-700">{error}</div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue-hover disabled:opacity-60"
            >
              {loading ? 'Creando...' : 'Crear empleado'}
            </button>
          </div>
        </form>

        {twoFactorResult && (
          <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">
              Clave 2FA generada para {twoFactorResult.email} (cópiala ahora, no volverá a mostrarse):
            </p>
            <p className="mt-2 font-mono text-base font-bold">{twoFactorResult.secret}</p>
            <p className="mt-1 break-all font-mono text-xs text-amber-800">
              {twoFactorResult.otpauthUrl}
            </p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border px-6 py-4">
          <h2 className="text-lg font-bold text-brand-navy">
            Usuarios registrados ({users.length})
          </h2>
          {tableFeedback && (
            <span className="text-xs font-medium text-brand-blue">{tableFeedback}</span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
              <tr>
                <th className="px-6 py-3">Nombre</th>
                <th className="px-6 py-3">Correo</th>
                <th className="px-6 py-3">Documento</th>
                <th className="px-6 py-3">Rol</th>
                <th className="px-6 py-3">2FA</th>
                <th className="px-6 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {users.map((u) => {
                const isSelf = String(u.id) === String(currentAdminId);
                const currentSelection = draftRoles[u.id] ?? u.role_code;
                const hasChanged = currentSelection !== u.role_code;

                return (
                  <tr key={u.id} className="hover:bg-brand-surface/50">
                    <td className="px-6 py-3 font-medium text-brand-navy">
                      {u.full_name}
                      {isSelf && (
                        <span className="ml-2 text-xs font-normal text-brand-muted">(Tú)</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-brand-muted">{u.email}</td>
                    <td className="px-6 py-3 text-brand-muted">
                      {u.tipo_documento} {u.documento}
                    </td>
                    <td className="px-6 py-3">
                      {isSelf ? (
                        <span className="rounded-full bg-brand-surface px-2.5 py-1 text-xs font-semibold text-brand-blue">
                          {u.role_code}
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <select
                            value={currentSelection}
                            onChange={(e) =>
                              setDraftRoles((prev) => ({ ...prev, [u.id]: e.target.value }))
                            }
                            className="rounded-lg border border-brand-border bg-white px-2 py-1 text-xs font-medium text-brand-navy focus:border-brand-accent focus:outline-none"
                          >
                            {allRoles.map((r) => (
                              <option key={r.code} value={r.code}>
                                {r.code} {r.requires_2fa ? '(2FA)' : ''}
                              </option>
                            ))}
                          </select>
                          {hasChanged && (
                            <button
                              type="button"
                              disabled={savingUserId === u.id}
                              onClick={() => handleRoleChange(u.id)}
                              className="rounded-md bg-brand-blue px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-brand-blue-hover disabled:opacity-60"
                            >
                              {savingUserId === u.id ? '...' : 'Guardar'}
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-3 text-xs font-medium text-brand-muted">
                      {u.two_factor_enabled ? 'Activa' : 'No'}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        className="rounded-md border border-brand-border px-3 py-1 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-brand-border bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-brand-navy">Editar usuario</h3>
            <p className="mt-1 text-xs text-brand-muted">
              Modifica los datos de {editingUser.email} (incluido su documento).
            </p>

            <form onSubmit={handleSaveUserEdit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-brand-navy">Nombre</label>
                  <input
                    type="text"
                    required
                    value={editNombre}
                    onChange={(e) => setEditNombre(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-navy">Apellido</label>
                  <input
                    type="text"
                    required
                    value={editApellido}
                    onChange={(e) => setEditApellido(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-brand-navy">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium text-brand-navy">Tipo</label>
                  <select
                    value={editTipoDoc}
                    onChange={(e) => setEditTipoDoc(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                  >
                    <option value="CC">CC</option>
                    <option value="CE">CE</option>
                    <option value="TI">TI</option>
                    <option value="PASS">PASS</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-brand-navy">Documento</label>
                  <input
                    type="text"
                    required
                    value={editDocumento}
                    onChange={(e) => setEditDocumento(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                  />
                </div>
              </div>

              {editError && <p className="text-xs font-medium text-red-700">{editError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="rounded-lg border border-brand-border px-4 py-2 text-xs font-semibold text-brand-navy hover:bg-brand-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="rounded-lg bg-brand-blue px-4 py-2 text-xs font-semibold text-white hover:bg-brand-blue-hover disabled:opacity-60"
                >
                  {editSaving ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}