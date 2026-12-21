'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Image as ImageIcon,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Star,
  Trash2,
} from 'lucide-react';

type TabKey = 'servicios' | 'galeria';

interface ServiceRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  short_description: string | null;
  base_price: string | number;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

interface GalleryRow {
  id: string;
  title: string;
  category: string;
  image_url: string;
  description: string | null;
  service_id: string | null;
  service_name: string | null;
  company_name: string | null;
  is_published: boolean;
  sort_order: number;
}

function formatCurrency(val: string | number): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '$0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(n);
}

export function CatalogGalleryManager() {
  const [activeTab, setActiveTab] = useState<TabKey>('servicios');
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [gallery, setGallery] = useState<GalleryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Form servicio
  const [sName, setSName] = useState('');
  const [sCategory, setSCategory] = useState('SOPORTE_TI');
  const [sShortDesc, setSShortDesc] = useState('');
  const [sPrice, setSPrice] = useState('0');
  const [sFeatured, setSFeatured] = useState(false);

  // Form galería
  const [gTitle, setGTitle] = useState('');
  const [gCategory, setGCategory] = useState('PROYECTOS');
  const [gImageUrl, setGImageUrl] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gServiceId, setGServiceId] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, gRes] = await Promise.all([fetch('/api/services'), fetch('/api/gallery')]);
      if (!sRes.ok || !gRes.ok) throw new Error('Error al cargar catálogo.');
      const [sData, gData] = await Promise.all([sRes.json(), gRes.json()]);
      setServices(sData.items ?? []);
      setGallery(gData.items ?? []);
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar servicios y galería.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const [sRes, gRes] = await Promise.all([fetch('/api/services'), fetch('/api/gallery')]);
        if (!sRes.ok || !gRes.ok) throw new Error('Error al cargar catálogo.');
        const [sData, gData] = await Promise.all([sRes.json(), gRes.json()]);
        if (!cancelled) {
          setServices(sData.items ?? []);
          setGallery(gData.items ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: 'error', text: 'Error al cargar servicios y galería.' });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchInitial();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return services;
    return services.filter((s) =>
      [s.name, s.category, s.slug, s.short_description]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q))
    );
  }, [services, search]);

  const filteredGallery = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return gallery;
    return gallery.filter((g) =>
      [g.title, g.category, g.description, g.service_name]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q))
    );
  }, [gallery, search]);

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: sName,
          category: sCategory,
          short_description: sShortDesc || null,
          base_price: Number(sPrice || 0),
          is_featured: sFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'Error al crear servicio.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Servicio "${data.item.name}" creado.` });
      setSName('');
      setSShortDesc('');
      setSPrice('0');
      setSFeatured(false);
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleService(id: string, field: 'is_active' | 'is_featured', nextVal: boolean) {
    setFeedback(null);
    try {
      const res = await fetch('/api/services', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, [field]: nextVal }),
      });
      if (!res.ok) throw new Error();
      setServices((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: nextVal } : s)));
    } catch {
      setFeedback({ type: 'error', text: 'No se pudo actualizar el servicio.' });
    }
  }

  async function handleCreateGallery(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: gTitle,
          category: gCategory,
          image_url: gImageUrl,
          description: gDesc || null,
          service_id: gServiceId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'Error al agregar elemento.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Elemento "${data.item.title}" agregado a la galería.` });
      setGTitle('');
      setGImageUrl('');
      setGDesc('');
      setGServiceId('');
      setShowForm(false);
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleGallery(id: string, nextVal: boolean) {
    setFeedback(null);
    try {
      const res = await fetch('/api/gallery', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, is_published: nextVal }),
      });
      if (!res.ok) throw new Error();
      setGallery((prev) => prev.map((g) => (g.id === id ? { ...g, is_published: nextVal } : g)));
    } catch {
      setFeedback({ type: 'error', text: 'No se pudo actualizar el elemento.' });
    }
  }

  async function handleDeleteGallery(id: string) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/gallery?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      setGallery((prev) => prev.filter((g) => g.id !== id));
      setFeedback({ type: 'ok', text: 'Elemento eliminado de la galería.' });
    } catch {
      setFeedback({ type: 'error', text: 'No se pudo eliminar el elemento.' });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Catálogo de Servicios y Galería Corporativa
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Administración del portafolio de servicios de TI y evidencias fotográficas de proyectos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-blue"
          >
            {showForm ? <X className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
            {showForm ? 'Cerrar' : activeTab === 'servicios' ? 'Nuevo servicio' : 'Nueva imagen'}
          </button>
        </div>
      </header>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="font-medium">{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Cerrar mensaje">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-brand-border pb-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab('servicios');
            setShowForm(false);
            setSearch('');
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'servicios'
              ? 'bg-brand-navy text-white shadow-sm'
              : 'bg-white text-brand-muted border border-brand-border hover:text-brand-navy'
          }`}
        >
          <Briefcase className="h-4 w-4" aria-hidden="true" />
          Servicios ({services.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('galeria');
            setShowForm(false);
            setSearch('');
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'galeria'
              ? 'bg-brand-navy text-white shadow-sm'
              : 'bg-white text-brand-muted border border-brand-border hover:text-brand-navy'
          }`}
        >
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
          Galería ({gallery.length})
        </button>
      </div>

      {showForm && activeTab === 'servicios' && (
        <form
          onSubmit={handleCreateService}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Nombre *</label>
            <input
              type="text"
              required
              value={sName}
              onChange={(e) => setSName(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Categoría</label>
            <select
              value={sCategory}
              onChange={(e) => setSCategory(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="SOPORTE_TI">Soporte TI</option>
              <option value="MANTENIMIENTO">Mantenimiento</option>
              <option value="REDES">Redes</option>
              <option value="DESARROLLO">Desarrollo</option>
              <option value="CONSULTORIA">Consultoría</option>
              <option value="CLOUD">Cloud</option>
              <option value="SEGURIDAD">Seguridad</option>
              <option value="OTRO">Otro</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Precio base (COP)</label>
            <input
              type="number"
              min={0}
              value={sPrice}
              onChange={(e) => setSPrice(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Descripción corta</label>
            <input
              type="text"
              value={sShortDesc}
              onChange={(e) => setSShortDesc(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-brand-navy">
            <input
              type="checkbox"
              checked={sFeatured}
              onChange={(e) => setSFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-brand-border"
            />
            Destacar en catálogo
          </label>
          <div className="flex justify-end md:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-blue disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Guardar servicio
            </button>
          </div>
        </form>
      )}

      {showForm && activeTab === 'galeria' && (
        <form
          onSubmit={handleCreateGallery}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Título *</label>
            <input
              type="text"
              required
              value={gTitle}
              onChange={(e) => setGTitle(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Categoría</label>
            <select
              value={gCategory}
              onChange={(e) => setGCategory(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="PROYECTOS">Proyectos</option>
              <option value="MANTENIMIENTO">Mantenimiento</option>
              <option value="REDES">Redes</option>
              <option value="INSTALACIONES">Instalaciones</option>
              <option value="EQUIPOS">Equipos</option>
              <option value="EVENTOS">Eventos</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Servicio relacionado</label>
            <select
              value={gServiceId}
              onChange={(e) => setGServiceId(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="">Ninguno</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-medium text-brand-navy">URL de imagen *</label>
            <input
              type="text"
              required
              placeholder="https://... o /images/..."
              value={gImageUrl}
              onChange={(e) => setGImageUrl(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div className="md:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Descripción</label>
            <input
              type="text"
              value={gDesc}
              onChange={(e) => setGDesc(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div className="flex justify-end md:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-blue disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Agregar a galería
            </button>
          </div>
        </form>
      )}

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-brand-muted" aria-hidden="true" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, título o categoría..."
          className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-brand-border bg-white py-16 text-sm text-brand-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Cargando catálogo...
        </div>
      ) : activeTab === 'servicios' ? (
        <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
          <div className="overflow-x-auto">
            {filteredServices.length === 0 ? (
              <p className="py-12 text-center text-sm text-brand-muted">No hay servicios registrados.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                  <tr>
                    <th className="px-4 py-3">Servicio</th>
                    <th className="px-4 py-3">Categoría</th>
                    <th className="px-4 py-3">Precio base</th>
                    <th className="px-4 py-3">Destacado</th>
                    <th className="px-4 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {filteredServices.map((s) => (
                    <tr key={s.id} className="hover:bg-brand-surface/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-brand-navy">{s.name}</p>
                        <p className="text-xs text-brand-muted">{s.short_description ?? s.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-brand-muted">{s.category}</td>
                      <td className="px-4 py-3 font-medium text-brand-navy">
                        {formatCurrency(s.base_price)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleService(s.id, 'is_featured', !s.is_featured)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            s.is_featured
                              ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Star className="h-3 w-3" aria-hidden="true" />
                          {s.is_featured ? 'Sí' : 'No'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleService(s.id, 'is_active', !s.is_active)}
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            s.is_active
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-red-50 text-red-700 ring-1 ring-red-200'
                          }`}
                        >
                          {s.is_active ? 'Activo' : 'Inactivo'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : filteredGallery.length === 0 ? (
        <div className="rounded-2xl border border-brand-border bg-white py-12 text-center text-sm text-brand-muted">
          No hay elementos en la galería.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGallery.map((g) => (
            <article
              key={g.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm"
            >
              <div className="aspect-video w-full bg-brand-surface">
                <img
                  src={g.image_url}
                  alt={g.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue">
                    {g.category}
                  </span>
                  <h3 className="mt-1 font-semibold text-brand-navy">{g.title}</h3>
                  {g.description && (
                    <p className="mt-1 text-xs text-brand-muted line-clamp-2">{g.description}</p>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-brand-border pt-3">
                  <button
                    type="button"
                    onClick={() => void handleToggleGallery(g.id, !g.is_published)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      g.is_published
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {g.is_published ? 'Publicada' : 'Oculta'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteGallery(g.id)}
                    aria-label={`Eliminar ${g.title}`}
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}