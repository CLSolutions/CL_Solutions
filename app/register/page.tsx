'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { evaluatePasswordStrength } from '@/lib/auth/password-policy';

type TipoDocumento = 'CC' | 'CE' | 'TI' | 'PASS';

export default function RegisterPage() {
  const router = useRouter();
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumento>('CC');
  const [documento, setDocumento] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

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
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          apellido,
          tipoDocumento,
          documento,
          email,
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se pudo completar el registro.');
        return;
      }

      router.push('/login');
    } catch {
      setError('Error de conexión. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-surface px-4 py-12">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-brand-border bg-white shadow-md">
        <div className="bg-brand-navy px-8 py-6 text-center text-white">
          <h1 className="text-2xl font-bold tracking-tight">CL SOLUTIONS</h1>
          <p className="mt-1 text-xs uppercase tracking-widest text-white/80">
            Registro de Clientes Corporativos
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nombre" className="block text-sm font-medium text-brand-navy">
                Nombre
              </label>
              <input
                id="nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
              />
            </div>
            <div>
              <label htmlFor="apellido" className="block text-sm font-medium text-brand-navy">
                Apellido
              </label>
              <input
                id="apellido"
                type="text"
                required
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
              />
            </div>
          </div>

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
                className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
              />
            </div>
          </div>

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
              placeholder="cliente@empresa.com"
              className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-brand-navy">
                Contraseña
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
                className="mt-1 rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-brand-navy">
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
                className="mt-1 rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent"
              />
            </div>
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
            {loading ? 'Creando cuenta...' : 'Crear cuenta de cliente'}
          </button>

          <p className="text-center text-sm text-brand-muted">
            ¿Ya tienes cuenta?{' '}
            <Link href="/login" className="font-medium text-brand-accent hover:text-brand-navy">
              Inicia sesión
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}