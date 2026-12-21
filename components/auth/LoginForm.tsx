'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ShieldCheck } from 'lucide-react';

export function LoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          ...(requires2FA ? { totpCode: totpCode.trim() } : {}),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.requires2fa && !requires2FA) {
          setRequires2FA(true);
          setError('Ingresa el código de verificación 2FA de 6 dígitos.');
          return;
        }
        setError(data.error ?? 'Credenciales inválidas. Verifica tus datos.');
        return;
      }

      if (data.requires2fa && !requires2FA) {
        setRequires2FA(true);
        return;
      }

      const targetPath = typeof data.dashboardPath === 'string' ? data.dashboardPath : '/';
      router.push(targetPath);
      router.refresh();
    } catch {
      setError('Error de conexión con el servidor. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
      {!requires2FA ? (
        <>
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-brand-navy"
            >
              Correo electrónico
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@empresa.com"
              className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-brand-navy"
              >
                Contraseña
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-brand-blue transition hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
            />
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-lg border border-brand-border bg-brand-surface px-3 py-2.5 text-xs text-brand-navy">
            <ShieldCheck className="h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
            <span>
              Esta cuenta requiere autenticación de dos factores (2FA).
            </span>
          </div>

          <div>
            <label
              htmlFor="totpCode"
              className="block text-xs font-medium text-brand-navy"
            >
              Código de verificación (6 dígitos)
            </label>
            <input
              id="totpCode"
              name="totpCode"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoComplete="one-time-code"
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-center font-mono text-base tracking-widest text-brand-navy focus:border-brand-accent focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setRequires2FA(false);
              setTotpCode('');
              setError(null);
            }}
            className="text-xs font-medium text-brand-muted hover:text-brand-navy hover:underline"
          >
            Volver a credenciales
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-brand-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue disabled:opacity-60"
      >
        {loading
          ? 'Verificando...'
          : requires2FA
          ? 'Confirmar código 2FA'
          : 'Iniciar sesión'}
      </button>
    </form>
  );
}