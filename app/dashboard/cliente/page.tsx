import Link from 'next/link';
import {
  UserCircle,
  HelpCircle,
  Briefcase,
  Headphones,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export default function ClienteDashboardPage() {
  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Cuenta activa
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-brand-navy">
          Bienvenido a tu Portal Corporativo
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Gestiona tu información de contacto, consulta nuestro portafolio de servicios o solicita soporte desde un solo lugar.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/dashboard/cliente/perfil"
          className="group rounded-2xl border border-brand-border bg-white p-6 shadow-sm transition hover:border-brand-accent hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
            <UserCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-brand-navy group-hover:text-brand-blue">
            Mi Perfil
          </h2>
          <p className="mt-1.5 text-sm text-brand-muted">
            Actualiza tu nombre, apellido y correo electrónico de contacto.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-blue">
            Ir a mi perfil
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href="/dashboard/cliente/ayuda"
          className="group rounded-2xl border border-brand-border bg-white p-6 shadow-sm transition hover:border-brand-accent hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-brand-navy group-hover:text-brand-blue">
            Centro de Ayuda
          </h2>
          <p className="mt-1.5 text-sm text-brand-muted">
            Consulta preguntas frecuentes, políticas de seguridad y guías de uso.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-blue">
            Ver ayuda
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href="/servicios"
          className="group rounded-2xl border border-brand-border bg-white p-6 shadow-sm transition hover:border-brand-accent hover:shadow-md"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Briefcase className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-brand-navy group-hover:text-brand-blue">
            Servicios Corporativos
          </h2>
          <p className="mt-1.5 text-sm text-brand-muted">
            Explora el catálogo completo de soluciones disponibles para tu empresa.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-blue">
            Explorar servicios
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      </div>

      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-brand-navy p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="text-base font-bold">¿Necesitas una cotización o soporte?</h2>
          <p className="mt-1 text-sm text-white/80">
            Nuestro equipo está disponible para atender requerimientos comerciales o técnicos.
          </p>
        </div>
        <Link
          href="/contacto"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-brand-navy transition hover:bg-brand-surface"
        >
          <Headphones className="h-4 w-4" aria-hidden="true" />
          Contactar ahora
        </Link>
      </section>
    </div>
  );
}