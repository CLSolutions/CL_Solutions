'use client';

import { useState } from 'react';

interface ProfileData {
  nombre: string;
  apellido: string;
  email: string;
  tipo_documento: string;
  documento: string;
}

interface ProfileEditorProps {
  initialProfile: ProfileData;
  canEditDocument: boolean;
}

export function ProfileEditor({ initialProfile, canEditDocument }: ProfileEditorProps) {
  const [nombre, setNombre] = useState(initialProfile.nombre);
  const [apellido, setApellido] = useState(initialProfile.apellido);
  const [email, setEmail] = useState(initialProfile.email);
  const [tipoDocumento, setTipoDocumento] = useState(initialProfile.tipo_documento);
  const [documento, setDocumento] = useState(initialProfile.documento);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    try {
      const payload: Record<string, string> = { nombre, apellido, email };
      if (canEditDocument) {
        payload.tipoDocumento = tipoDocumento;
        payload.documento = documento;
      }

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: data.error ?? 'No se pudo actualizar el perfil.' });
        return;
      }

      setNombre(data.user.nombre);
      setApellido(data.user.apellido);
      setEmail(data.user.email);
      setTipoDocumento(data.user.tipo_documento);
      setDocumento(data.user.documento);
      setMessage({ type: 'ok', text: 'Datos actualizados correctamente.' });
    } catch {
      setMessage({ type: 'error', text: 'Error de conexión.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-brand-navy">Mi perfil</h2>
      <p className="mt-1 text-sm text-brand-muted">
        {canEditDocument
          ? 'Como administrador puedes actualizar todos tus datos, incluido tu documento.'
          : 'Puedes actualizar tu nombre y correo. El documento solo puede ser modificado por un administrador.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-brand-navy">Nombre</label>
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-navy">Apellido</label>
          <input
            type="text"
            required
            value={apellido}
            onChange={(e) => setApellido(e.target.value)}
            className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-navy">Correo electrónico</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-sm font-medium text-brand-navy">Tipo</label>
            <select
              value={tipoDocumento}
              disabled={!canEditDocument}
              onChange={(e) => setTipoDocumento(e.target.value)}
              className="mt-1 w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none disabled:cursor-not-allowed disabled:bg-brand-surface disabled:text-brand-muted"
            >
              <option value="CC">CC</option>
              <option value="CE">CE</option>
              <option value="TI">TI</option>
              <option value="PASS">PASS</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-brand-navy">Documento</label>
            <input
              type="text"
              required
              value={documento}
              disabled={!canEditDocument}
              onChange={(e) => setDocumento(e.target.value)}
              className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none disabled:cursor-not-allowed disabled:bg-brand-surface disabled:text-brand-muted"
            />
          </div>
        </div>

        <div className="md:col-span-2 flex items-center justify-between gap-4 pt-2">
          <div
            className={`text-sm ${
              message?.type === 'error' ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {message?.text}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue-hover disabled:opacity-60"
          >
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </section>
  );
}