'use client';

import { useState } from 'react';
import type { PortfolioItem } from '@/lib/data/corporate';

type FilterValue = 'ALL' | PortfolioItem['category'];

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'SISTEMAS', label: 'Sistemas' },
  { value: 'SOPORTE_REDES', label: 'Soporte & Redes' },
];

export function PortfolioGrid({ items }: { items: PortfolioItem[] }) {
  const [filter, setFilter] = useState<FilterValue>('ALL');

  const visibleItems = filter === 'ALL' ? items : items.filter((item) => item.category === filter);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((btn) => (
          <button
            key={btn.value}
            type="button"
            onClick={() => setFilter(btn.value)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              filter === btn.value
                ? 'bg-blue-700 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {visibleItems.map((item) => (
          <article key={item.id} className="flex flex-col rounded-lg border border-slate-200 bg-white p-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              {item.category === 'SISTEMAS' ? 'Sistemas' : 'Soporte & Redes'}
            </span>
            <h2 className="mt-2 text-lg font-semibold text-slate-900">{item.title}</h2>
            <p className="mt-1 text-xs font-medium text-slate-500">{item.clientSector}</p>
            <p className="mt-3 flex-1 text-sm text-slate-600">{item.impact}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {item.stack.map((tech) => (
                <span key={tech} className="rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                  {tech}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}