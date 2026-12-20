'use client';

import { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';

export interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  unit_price: string | number;
  stock_quantity: number;
  min_stock_alert: number;
  status: 'ACTIVO' | 'INACTIVO' | 'AGOTADO';
}

const CATEGORIES = [
  'Software Empresarial',
  'Infraestructura y Redes',
  'Ciberseguridad',
  'Servicios en la Nube',
  'Hardware',
  'Consultoría y Soporte',
] as const;

function formatCurrency(value: string | number): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return '$0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(num);
}

export function InventoryManager({ initialProducts }: { initialProducts: ProductRecord[] }) {
  const [products, setProducts] = useState<ProductRecord[]>(initialProducts);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('TODAS');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [unitPrice, setUnitPrice] = useState('0');
  const [stockQuantity, setStockQuantity] = useState('0');
  const [minStockAlert, setMinStockAlert] = useState('5');
  const [status, setStatus] = useState<'ACTIVO' | 'INACTIVO' | 'AGOTADO'>('ACTIVO');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesQuery =
        !q ||
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'TODAS' || p.category === categoryFilter;
      const matchesStatus = statusFilter === 'TODOS' || p.status === statusFilter;
      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  function openCreateModal() {
    setEditing(null);
    setSku('');
    setName('');
    setCategory(CATEGORIES[0]);
    setDescription('');
    setUnitPrice('0');
    setStockQuantity('0');
    setMinStockAlert('5');
    setStatus('ACTIVO');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(product: ProductRecord) {
    setEditing(product);
    setSku(product.sku);
    setName(product.name);
    setCategory(product.category);
    setDescription(product.description);
    setUnitPrice(String(product.unit_price));
    setStockQuantity(String(product.stock_quantity));
    setMinStockAlert(String(product.min_stock_alert));
    setStatus(product.status);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);
    setSaving(true);

    const payload = {
      sku,
      name,
      category,
      description,
      unitPrice: Number(unitPrice),
      stockQuantity: Number(stockQuantity),
      minStockAlert: Number(minStockAlert),
      status,
    };

    try {
      const url = editing ? `/api/admin/products/${editing.id}` : '/api/admin/products';
      const method = editing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? 'No se pudo guardar el producto.');
        return;
      }

      if (editing) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editing.id ? data.product : p))
        );
        setFeedback({ type: 'success', message: `Producto ${data.product.sku} actualizado.` });
      } else {
        setProducts((prev) => [data.product, ...prev]);
        setFeedback({ type: 'success', message: `Producto ${data.product.sku} registrado.` });
      }

      setModalOpen(false);
    } catch {
      setFormError('Error de conexión al guardar el producto.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: ProductRecord) {
    const confirmed = window.confirm(
      `¿Confirmas eliminar el producto "${product.name}" (${product.sku})?`
    );
    if (!confirmed) return;

    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error ?? 'No se pudo eliminar.' });
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setFeedback({ type: 'success', message: `Producto ${product.sku} eliminado.` });
    } catch {
      setFeedback({ type: 'error', message: 'Error de conexión al eliminar.' });
    }
  }

  return (
    <div className="space-y-6">
      {/* Barra de búsqueda, filtros y acción */}
      <section className="flex flex-col gap-4 rounded-2xl border border-brand-border bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por SKU, nombre o categoría..."
              aria-label="Buscar productos"
              className="w-full rounded-lg border border-brand-border py-2 pl-9 pr-3 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar por categoría"
            className="rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          >
            <option value="TODAS">Todas las categorías</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filtrar por estado"
            className="rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="ACTIVO">Activo</option>
            <option value="AGOTADO">Agotado</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-navy px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-blue"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nuevo producto</span>
        </button>
      </section>

      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Tabla de inventario */}
      <section className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-surface text-xs uppercase tracking-wider text-brand-muted">
              <tr>
                <th className="px-6 py-3">SKU</th>
                <th className="px-6 py-3">Producto</th>
                <th className="px-6 py-3">Categoría</th>
                <th className="px-6 py-3">Precio Unitario</th>
                <th className="px-6 py-3">Existencias</th>
                <th className="px-6 py-3">Estado</th>
                <th className="px-6 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-brand-muted">
                    No se encontraron productos con los filtros actuales.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLowStock = p.stock_quantity <= p.min_stock_alert;
                  return (
                    <tr key={p.id} className="hover:bg-brand-surface/50">
                      <td className="px-6 py-3 font-mono text-xs font-semibold text-brand-navy">
                        {p.sku}
                      </td>
                      <td className="px-6 py-3 font-medium text-brand-navy">{p.name}</td>
                      <td className="px-6 py-3 text-brand-muted">{p.category}</td>
                      <td className="px-6 py-3 font-medium text-brand-navy">
                        {formatCurrency(p.unit_price)}
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isLowStock
                              ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                              : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          }`}
                        >
                          {p.stock_quantity} und.
                        </span>
                      </td>
                      <td className="px-6 py-3 text-xs font-semibold text-brand-muted">
                        {p.status}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            aria-label={`Editar ${p.name}`}
                            title={`Editar ${p.name}`}
                            className="rounded-md border border-brand-border p-1.5 text-brand-navy transition hover:bg-brand-surface"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            aria-label={`Eliminar ${p.name}`}
                            title={`Eliminar ${p.name}`}
                            className="rounded-md border border-red-200 p-1.5 text-red-700 transition hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal de creación / edición */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-brand-border bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-brand-navy">
              {editing ? 'Editar producto' : 'Registrar nuevo producto'}
            </h3>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-brand-navy">SKU *</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="CL-SW-001"
                    className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-navy">Categoría *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-brand-navy">Nombre *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-brand-navy">Descripción</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-brand-navy">
                    Precio unitario (COP) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-navy">
                    Existencias *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-navy">
                    Alerta stock mín.
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={minStockAlert}
                    onChange={(e) => setMinStockAlert(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-brand-navy">Estado</label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as 'ACTIVO' | 'INACTIVO' | 'AGOTADO')
                  }
                  className="mt-1 w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
                >
                  <option value="ACTIVO">Activo</option>
                  <option value="INACTIVO">Inactivo</option>
                  <option value="AGOTADO">Agotado</option>
                </select>
              </div>

              {formError && <p className="text-xs font-medium text-red-700">{formError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-brand-border px-4 py-2 text-xs font-semibold text-brand-navy hover:bg-brand-surface"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-blue px-4 py-2 text-xs font-semibold text-white hover:bg-brand-blue-hover disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : 'Guardar producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}