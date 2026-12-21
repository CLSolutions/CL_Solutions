'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Mail,
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  CreditCard,
} from 'lucide-react';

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
  const router = useRouter();
  const [nombre, setNombre] = useState(initialProfile.nombre);
  const [apellido, setApellido] = useState(initialProfile.apellido);
  const [email, setEmail] = useState(initialProfile.email);
  const [tipoDocumento, setTipoDocumento] = useState(initialProfile.tipo_documento);
  const [documento, setDocumento] = useState(initialProfile.documento);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const initials = `${(nombre || 'U')[0]}${(apellido || '')[0] ?? ''}`.toUpperCase();
  const fullName = `${nombre} ${apellido}`.trim() || 'Usuario';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    try {
      const payload: Record<string, string> = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        email: email.trim(),
      };
      if (canEditDocument) {
        payload.tipoDocumento = tipoDocumento;
        payload.documento = documento.trim();
      }

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: 'error',
          text: data.error ?? 'No se pudo actualizar el perfil.',
        });
        return;
      }

      setNombre(data.user.nombre);
      setApellido(data.user.apellido);
      setEmail(data.user.email);
      setTipoDocumento(data.user.tipo_documento);
      setDocumento(data.user.documento);
      setMessage({
        type: 'ok',
        text: 'Información actualizada correctamente.',
      });
      router.refresh();
    } catch {
      setMessage({
        type: 'error',
        text: 'Error de conexión con el servidor. Intente nuevamente.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Columna izquierda: Tarjeta de identidad */}
      <aside className="space-y-4 lg:col-span-1">
        <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
          <div className="h-20 bg-brand-navy" />
          <div className="px-6 pb-6">
            <div className="-mt-10 flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-brand-blue text-2xl font-bold text-white shadow-sm">
              {initials}
            </div>

            <h2 className="mt-4 text-lg font-bold text-brand-navy">{fullName}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-brand-muted">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{email}</span>
            </p>

            <div className="mt-5 space-y-2.5 border-t border-brand-border pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-brand-muted">Identificación</span>
                <span className="font-semibold text-brand-navy">
                  {tipoDocumento} {documento}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-brand-muted">Edición de documento</span>
                {canEditDocument ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Habilitada
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Solo lectura
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-brand-border bg-white p-5 text-xs text-brand-muted shadow-sm">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
            <p className="leading-relaxed">
              Tus datos están protegidos y solo se utilizan para la gestión de tu cuenta y comunicaciones oficiales de CL Solutions.
            </p>
          </div>
        </div>
      </aside>

      {/* Columna derecha: Formulario principal */}
      <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-8 lg:col-span-2">
        <div className="border-b border-brand-border pb-4">
          <h2 className="text-lg font-bold text-brand-navy">Información personal</h2>
          <p className="mt-1 text-sm text-brand-muted">
            {canEditDocument
              ? 'Como administrador puedes actualizar todos tus datos, incluido tu documento de identidad.'
              : 'Mantén actualizados tu nombre y correo electrónico de contacto.'}
          </p>
        </div>

        {message && (
          <div
            role={message.type === 'error' ? 'alert' : 'status'}
            className={`mt-5 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              message.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {message.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="font-medium">{message.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setMessage(null)}
              aria-label="Cerrar notificación"
              className="rounded p-0.5 opacity-70 transition hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-nombre"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-brand-navy"
              >
                <User className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
                Nombre
              </label>
              <input
                id="profile-nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm text-brand-navy transition focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-apellido"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-brand-navy"
              >
                <User className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
                Apellido
              </label>
              <input
                id="profile-apellido"
                type="text"
                required
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm text-brand-navy transition focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-brand-navy"
            >
              <Mail className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
              Correo electrónico
            </label>
            <input
              id="profile-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm text-brand-navy transition focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20"
            />
          </div>

          <div className="rounded-xl border border-brand-border bg-brand-surface/60 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-medium text-brand-navy">
                <CreditCard className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
                Documento de identidad
              </span>
              {!canEditDocument && (
                <span className="inline-flex items-center gap-1 text-xs text-brand-muted">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Modificación restringida al administrador
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="profile-tipo" className="sr-only">
                  Tipo de documento
                </label>
                <select
                  id="profile-tipo"
                  value={tipoDocumento}
                  disabled={!canEditDocument}
                  onChange={(e) => setTipoDocumento(e.target.value)}
                  className="w-full rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-navy transition focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                >
                  <option value="CC">CC</option>
                  <option value="CE">CE</option>
                  <option value="TI">TI</option>
                  <option value="PASS">PASS</option>
                </select>
              </div>
              <div className="col-span-2">
                <label htmlFor="profile-documento" className="sr-only">
                  Número de documento
                </label>
                <input
                  id="profile-documento"
                  type="text"
                  required
                  value={documento}
                  disabled={!canEditDocument}
                  onChange={(e) => setDocumento(e.target.value)}
                  className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm text-brand-navy transition focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-brand-border pt-5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {saving ? 'Guardando cambios...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}