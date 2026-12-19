import Link from 'next/link';
import { CORPORATE_METRICS, SERVICES } from '@/lib/data/corporate';

export default function HomePage() {
  return (
    <>
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Infraestructura • Desarrollo • Soporte 24/7
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Soluciones en sistemas e innovación para empresas que no pueden detenerse.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-slate-300">
            Garantizamos continuidad operativa, desarrollamos software a la medida y protegemos tu infraestructura tecnológica con estándares corporativos.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/servicios" className="rounded-md bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700">
              Explorar Servicios
            </Link>
            <Link href="/portafolio" className="rounded-md border border-slate-600 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-900">
              Ver Casos de Éxito
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-12 lg:grid-cols-4 sm:px-6 lg:px-8">
          {CORPORATE_METRICS.map((metric) => (
            <div key={metric.label} className="border-l-2 border-blue-700 pl-4">
              <p className="text-3xl font-bold text-slate-900">{metric.value}</p>
              <p className="mt-1 text-sm text-slate-600">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Líneas de Negocio</h2>
            <p className="mt-2 text-slate-600">Capacidades integrales de ingeniería informática y soporte.</p>
          </div>
          <Link href="/servicios" className="hidden text-sm font-semibold text-blue-700 hover:underline sm:inline">
            Ver catálogo completo →
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.slice(0, 3).map((service) => (
            <article key={service.id} className="rounded-lg border border-slate-200 p-6 transition hover:border-blue-700">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">{service.category}</p>
              <h3 className="mt-2 text-xl font-semibold text-slate-900">{service.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{service.summary}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}