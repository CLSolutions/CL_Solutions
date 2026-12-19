import { SERVICES } from '@/lib/data/corporate';

export default function ServiciosPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Catálogo de Servicios</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Soluciones informáticas completas diseñadas para mantener la tecnología de tu negocio siempre activa y actualizada.
      </p>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        {SERVICES.map((service) => (
          <article key={service.id} className="rounded-lg border border-slate-200 bg-white p-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">{service.category}</span>
            <h2 className="mt-2 text-xl font-semibold text-slate-900">{service.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{service.summary}</p>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {service.features.map((feat) => (
                <li key={feat}>{feat}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}