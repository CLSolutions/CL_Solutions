'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function TwoFactorPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/2fa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Código inválido.');
        return;
      }

      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError('Error de conexión.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-surface px-4 py-12">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-brand-border bg-white shadow-md">
        <div className="bg-brand-navy px-6 py-5 text-center text-white">
          <h1 className="text-lg font-bold tracking-tight">Verificación en dos pasos</h1>
          <p className="mt-1 text-xs text-white/80">Seguridad 2FA — CL Solutions</p>
        </div>

        <div className="p-6">
          <p className="text-center text-sm text-brand-muted">
            Ingresa el código de 6 dígitos de tu aplicación autenticadora.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full rounded-lg border border-brand-border px-4 py-3 text-center text-2xl font-semibold tracking-[0.4em] text-brand-navy focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
            />

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue-hover focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 disabled:opacity-60"
            >
              {loading ? 'Validando...' : 'Verificar'}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link href="/login" className="text-xs font-medium text-brand-accent hover:text-brand-navy">
              ← Volver al inicio de sesión
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}