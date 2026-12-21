import Link from 'next/link';
import { LoginForm } from '@/components/auth/LoginForm';

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-brand-border bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-navy text-sm font-black tracking-tight text-white">
            CL
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-brand-navy">
            Iniciar sesión
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Accede al portal corporativo de CL Solutions.
          </p>
        </div>

        <LoginForm />

        <div className="mt-6 border-t border-brand-border pt-4 text-center text-xs text-brand-muted">
          ¿Aún no tienes cuenta de cliente?{' '}
          <Link
            href="/register"
            className="font-semibold text-brand-blue hover:underline"
          >
            Regístrate aquí
          </Link>
        </div>
      </div>
    </div>
  );
}