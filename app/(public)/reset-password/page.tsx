'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { evaluatePasswordStrength } from '@/lib/auth/password-policy';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const strength = evaluatePasswordStrength(password);
    if (!strength.valid) {
      setError(strength.errorMessage ?? 'La contraseña no cumple los requisitos de seguridad.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se pudo restablecer la contraseña.');
        return;
      }

      setSuccess(data.message);
      setPassword('');
      setConfirmPassword('');
    } catch {
      setError('Error de conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">Nueva contraseña</h1>
      <p className="mt-2 text-sm text-slate-600">
        Define una nueva contraseña segura (mínimo 8 caracteres, mayúscula, minúscula, número y símbolo).
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="password" className="block text-xs font-medium text-slate-700">
            Nueva contraseña
          </label>
          <PasswordInput
            id="password"
            name="password"
            required
            disabled={loading}
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            showStrengthMeter={true}
            className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-xs font-medium text-slate-700">
            Confirmar contraseña
          </label>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            required
            disabled={loading}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            showStrengthMeter={false}
            className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {error && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            {success}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !token}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? 'Actualizando...' : 'Restablecer contraseña'}
        </button>
      </form>

      <div className="mt-6 text-center text-xs text-slate-600">
        <Link href="/login" className="font-semibold text-blue-700 hover:underline">
          Ir a iniciar sesión
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-6 py-12">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-slate-100" />}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}