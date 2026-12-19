'use client';

import { useState } from 'react';

export interface RoleOption {
  code: string;
  name: string;
  requires_2fa: boolean;
}

export interface UserRow {
  id: string;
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
  const [users, setUsers] = useState<UserRow[]>(initialUsers);
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('CC');
  const [documento, setDocumento] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleCode, setRoleCode] = useState(roles[0]?.code ?? 'SOPORTE_TECNICO');
  const [loading, setLoading] = useState(false);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [draftRoles, setDraftRoles] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [tableFeedback, setTableFeedback] = useState<string | null>(null);
  const [twoFactorResult, setTwoFactorResult] = useState<{
    email: string;
    secret: string;
    otpauthUrl: string;
  } | null>(null);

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

      setUsers((prev) => [data.user, ...prev]);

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
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {users.map((u) => {
                const isSelf = String(u.id) === String(currentAdminId);
                const currentSelection = draftRoles[u.id] ?? u.role_code;
                const hasChanged = currentSelection !== u.role_code;

                return (
                  <tr key={u.id} className="hover:bg-brand-surface/50">
                    <td className="px-6 py-3 font-medium text-brand-navy">{u.full_name}</td>
                    <td className="px-6 py-3 text-brand-muted">{u.email}</td>
                    <td className="px-6 py-3 text-brand-muted">
                      {u.tipo_documento} {u.documento}
                    </td>
                    <td className="px-6 py-3">
                      {isSelf ? (
                        <span className="rounded-full bg-brand-surface px-2.5 py-1 text-xs font-semibold text-brand-blue">
                          {u.role_code} (Tú)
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}