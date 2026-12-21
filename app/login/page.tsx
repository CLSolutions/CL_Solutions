'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PasswordInput } from '@/components/ui/PasswordInput';

type LoginMode = 'email' | 'document';
type TipoDocumento = 'CC' | 'CE' | 'TI' | 'PASS';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>('email');
  const [email, setEmail] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumento>('CC');
  const [documento, setDocumento] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload =
        mode === 'email'
          ? { mode: 'email', email, password }
          : { mode: 'document', tipoDocumento, documento, password };

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se pudo iniciar sesión.');
        return;
      }

      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError('Error de conexión. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-surface px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-brand-border bg-white shadow-md">
        <div className="bg-brand-navy px-8 py-6 text-center text-white">
          <h1 className="text-2xl font-bold tracking-tight">CL SOLUTIONS</h1>
          <p className="mt-1 text-xs uppercase tracking-widest text-white/80">
            Acceso al Portal Corporativo
          </p>
        </div>

        <div className="p-8">
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-brand-border bg-brand-surface p-1">
            <button
              type="button"
              onClick={() => {
                setMode('email');
                setError(null);
              }}
              className={`rounded-md py-2 text-sm font-medium transition ${
                mode === 'email'
                  ? 'bg-brand-blue text-white shadow-sm'
                  : 'text-brand-muted hover:text-brand-navy'
              }`}
            >
              Correo electrónico
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('document');
                setError(null);
              }}
              className={`rounded-md py-2 text-sm font-medium transition ${
                mode === 'document'
                  ? 'bg-brand-blue text-white shadow-sm'
                  : 'text-brand-muted hover:text-brand-navy'
              }`}
            >
              Documento
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'email' ? (
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-brand-navy">
                  Correo electrónico
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@clsolutions.com"
                  className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy placeholder:text-brand-muted/60 focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
                />
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="tipoDocumento" className="block text-sm font-medium text-brand-navy">
                    Tipo
                  </label>
                  <select
                    id="tipoDocumento"
                    value={tipoDocumento}
                    onChange={(e) => setTipoDocumento(e.target.value as TipoDocumento)}
                    className="mt-1 w-full rounded-lg border border-brand-border bg-white px-2 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
                  >
                    <option value="CC">CC</option>
                    <option value="CE">CE</option>
                    <option value="TI">TI</option>
                    <option value="PASS">PASS</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label htmlFor="documento" className="block text-sm font-medium text-brand-navy">
                    Número de documento
                  </label>
                  <input
                    id="documento"
                    type="text"
                    required
                    value={documento}
                    onChange={(e) => setDocumento(e.target.value)}
                    placeholder="1020304050"
                    className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy placeholder:text-brand-muted/60 focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-brand-navy">
                Contraseña
              </label>
              <PasswordInput
                 id="password"
                 name="password"
                 value={password}
                 onChange={setPassword}
                 placeholder="Tu contraseña"
                 autoComplete="current-password"
                 required
                 disabled={loading}
                 showStrengthMeter={false}
                 className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue-hover focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 disabled:opacity-60"
            >
              {loading ? 'Verificando...' : 'Iniciar sesión'}
            </button>

            <div className="mt-4 flex flex-col items-center gap-2 text-center">
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-brand-accent hover:text-brand-navy hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
              <Link
                href="/register"
                className="text-sm font-medium text-brand-accent hover:text-brand-navy hover:underline"
              >
                ¿Eres cliente? Regístrate aquí
              </Link>
            </div>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-sm font-medium text-brand-accent hover:text-brand-navy">
              ← Volver al sitio principal
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}