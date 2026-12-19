import Link from 'next/link';
import { PRODUCT_CATEGORIES } from '@/lib/data/corporate';

export default function ProductosPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Tecnología y Suministros</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Equipamiento, periféricos, insumos y licenciamiento para equipar y mantener tu espacio de trabajo.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {PRODUCT_CATEGORIES.map((category) => (
          <article key={category.id} className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-semibold text-slate-900">{category.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{category.description}</p>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {category.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="mt-10">
        <Link href="/contacto" className="inline-flex rounded-md bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
          Consultar disponibilidad y cotizar
        </Link>
      </div>
    </section>
  );
}