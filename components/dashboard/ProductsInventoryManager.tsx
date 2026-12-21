'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Package,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  X,
} from 'lucide-react';

type ProductStatus = 'ACTIVO' | 'INACTIVO' | 'AGOTADO' | 'DESCONTINUADO';

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: string;
  description: string | null;
  unit_price: string | number;
  stock_quantity: number;
  min_stock_alert: number;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

const STATUS_BADGE: Record<ProductStatus, string> = {
  ACTIVO: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  INACTIVO: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  AGOTADO: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  DESCONTINUADO: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
};

function formatCurrency(val: string | number): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '$0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(n);
}

export function ProductsInventoryManager() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('HARDWARE');
  const [description, setDescription] = useState('');
  const [unitPrice, setUnitPrice] = useState('0');
  const [stockQuantity, setStockQuantity] = useState('0');
  const [minStockAlert, setMinStockAlert] = useState('5');
  const [status, setStatus] = useState<ProductStatus>('ACTIVO');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/products');
      if (!res.ok) throw new Error('Error al cargar inventario.');
      const data = await res.json();
      setProducts(data.items ?? []);
    } catch {
      setFeedback({ type: 'error', text: 'Error al cargar el inventario del servidor.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const res = await fetch('/api/products');
        if (!res.ok) throw new Error('Error al cargar inventario.');
        const data = await res.json();
        if (!cancelled) {
          setProducts(data.items ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: 'error', text: 'Error al cargar el inventario del servidor.' });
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

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'TODOS' && p.status !== statusFilter) return false;
      if (!q) return true;
      return [p.sku, p.name, p.category, p.slug]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q));
    });
  }, [products, search, statusFilter]);

  const metrics = useMemo(() => {
    let inventoryValue = 0;
    let lowStockCount = 0;

    for (const p of products) {
      const price = Number(p.unit_price ?? 0);
      const qty = Number(p.stock_quantity ?? 0);
      if (Number.isFinite(price) && Number.isFinite(qty)) {
        inventoryValue += price * qty;
      }
      if (qty <= Number(p.min_stock_alert ?? 0)) {
        lowStockCount += 1;
      }
    }

    return { inventoryValue, lowStockCount };
  }, [products]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sku,
          name,
          category,
          description: description || null,
          unit_price: Number(unitPrice || 0),
          stock_quantity: Number(stockQuantity || 0),
          min_stock_alert: Number(minStockAlert || 0),
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo registrar el producto.' });
        return;
      }
      setFeedback({ type: 'ok', text: `Producto "${data.item.name}" (${data.item.sku}) creado.` });
      setSku('');
      setName('');
      setDescription('');
      setUnitPrice('0');
      setStockQuantity('0');
      setMinStockAlert('5');
      setStatus('ACTIVO');
      setShowForm(false);
      await loadProducts();
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión al guardar.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: ProductStatus) {
    setFeedback(null);
    try {
      const res = await fetch('/api/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar el estado.' });
        return;
      }
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p)));
      setFeedback({ type: 'ok', text: 'Estado actualizado.' });
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  async function handleAdjustStock(id: string, nextQty: number) {
    if (nextQty < 0) return;
    setFeedback(null);
    try {
      const res = await fetch('/api/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, stock_quantity: nextQty }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'No se pudo actualizar el stock.' });
        return;
      }
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, stock_quantity: nextQty } : p)));
    } catch {
      setFeedback({ type: 'error', text: 'Error de conexión.' });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Gestión de Inventario y Productos
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Control de catálogo, existencias, alertas de stock mínimo y valoración del inventario.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadProducts()}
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
            {showForm ? 'Cerrar formulario' : 'Nuevo producto'}
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Total Productos (SKUs)
          </p>
          <p className="mt-2 text-3xl font-bold text-brand-navy">{products.length}</p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Valorización Total
          </p>
          <p className="mt-2 text-2xl font-bold text-brand-navy">
            {formatCurrency(metrics.inventoryValue)}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Alertas de Stock Bajo
          </p>
          <p
            className={`mt-2 text-3xl font-bold ${
              metrics.lowStockCount > 0 ? 'text-amber-600' : 'text-emerald-700'
            }`}
          >
            {metrics.lowStockCount}
          </p>
        </div>
      </section>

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

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-4"
        >
          <h2 className="md:col-span-2 lg:col-span-4 text-base font-bold text-brand-navy">
            Registrar Producto
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">SKU *</label>
            <input
              type="text"
              required
              placeholder="HW-SSD-512"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Nombre *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Categoría</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Precio unitario (COP)</label>
            <input
              type="number"
              min={0}
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Stock actual</label>
            <input
              type="number"
              min={0}
              step={1}
              value={stockQuantity}
              onChange={(e) => setStockQuantity(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Alerta stock mínimo</label>
            <input
              type="number"
              min={0}
              step={1}
              value={minStockAlert}
              onChange={(e) => setMinStockAlert(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-brand-navy">Estado</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProductStatus)}
              className="w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
            >
              <option value="ACTIVO">Activo</option>
              <option value="INACTIVO">Inactivo</option>
              <option value="AGOTADO">Agotado</option>
              <option value="DESCONTINUADO">Descontinuado</option>
            </select>
          </div>

          <div className="md:col-span-2 lg:col-span-4">
            <label className="mb-1 block text-xs font-medium text-brand-navy">Descripción</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy"
            />
          </div>

          <div className="flex justify-end md:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-blue disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Guardar producto
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-brand-muted" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por SKU, nombre o categoría..."
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="ACTIVO">Activo</option>
          <option value="INACTIVO">Inactivo</option>
          <option value="AGOTADO">Agotado</option>
          <option value="DESCONTINUADO">Descontinuado</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando inventario...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-brand-muted">
              <Package className="h-6 w-6 opacity-50" aria-hidden="true" />
              <p>No hay productos registrados con el filtro actual.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Producto</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Precio</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {filteredProducts.map((p) => {
                  const isLow = p.stock_quantity <= p.min_stock_alert;
                  return (
                    <tr key={p.id} className="hover:bg-brand-surface/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-brand-navy">
                        {p.sku}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-brand-navy">{p.name}</p>
                        {isLow && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            Stock bajo (mín. {p.min_stock_alert})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-brand-muted">{p.category}</td>
                      <td className="px-4 py-3 font-medium text-brand-navy">
                        {formatCurrency(p.unit_price)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleAdjustStock(p.id, p.stock_quantity - 1)}
                            disabled={p.stock_quantity <= 0}
                            className="h-6 w-6 rounded border border-brand-border text-xs font-bold text-brand-navy hover:bg-brand-surface disabled:opacity-40"
                            aria-label={`Disminuir stock de ${p.name}`}
                          >
                            -
                          </button>
                          <span className="w-8 text-center text-xs font-semibold text-brand-navy">
                            {p.stock_quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleAdjustStock(p.id, p.stock_quantity + 1)}
                            className="h-6 w-6 rounded border border-brand-border text-xs font-bold text-brand-navy hover:bg-brand-surface"
                            aria-label={`Aumentar stock de ${p.name}`}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={p.status}
                          onChange={(e) => void handleStatusChange(p.id, e.target.value as ProductStatus)}
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[p.status] ?? ''}`}
                        >
                          <option value="ACTIVO">ACTIVO</option>
                          <option value="INACTIVO">INACTIVO</option>
                          <option value="AGOTADO">AGOTADO</option>
                          <option value="DESCONTINUADO">DESCONTINUADO</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}