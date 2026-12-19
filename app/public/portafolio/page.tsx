import { PORTFOLIO_ITEMS } from '@/lib/data/corporate';
import { PortfolioGrid } from '@/components/public/PortfolioGrid';

export default function PortafolioPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Casos Reales y Portafolio</h1>
      <p className="mt-2 mb-8 max-w-2xl text-slate-600">
        Proyectos implementados en infraestructura, desarrollo de sistemas y recuperación operativa.
      </p>
      <PortfolioGrid items={PORTFOLIO_ITEMS} />
    </section>
  );
}