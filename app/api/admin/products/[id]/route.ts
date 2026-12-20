import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

const ALLOWED_STATUSES = new Set(['ACTIVO', 'INACTIVO', 'AGOTADO']);

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const session = await verifySessionToken(token);
  if (!session || session.role !== 'ADMIN') return null;
  return session;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json();
    const sku = String(body.sku ?? '').trim().toUpperCase();
    const name = String(body.name ?? '').trim();
    const category = String(body.category ?? '').trim();
    const description = String(body.description ?? '').trim();
    const unitPrice = Number(body.unitPrice);
    const stockQuantity = Math.floor(Number(body.stockQuantity));
    const minStockAlert = Math.floor(Number(body.minStockAlert ?? 5));
    let status = String(body.status ?? 'ACTIVO').trim().toUpperCase();

    if (!sku || !name || !category) {
      return NextResponse.json(
        { error: 'Los campos SKU, nombre y categoría son obligatorios.' },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(unitPrice) ||
      unitPrice < 0 ||
      !Number.isFinite(stockQuantity) ||
      stockQuantity < 0 ||
      !Number.isFinite(minStockAlert) ||
      minStockAlert < 0
    ) {
      return NextResponse.json(
        { error: 'Precio, existencias y stock mínimo deben ser números no negativos.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_STATUSES.has(status)) status = 'ACTIVO';
    if (stockQuantity === 0 && status === 'ACTIVO') status = 'AGOTADO';

    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      UPDATE products
      SET
        sku = ${sku},
        name = ${name},
        category = ${category},
        description = ${description},
        unit_price = ${unitPrice},
        stock_quantity = ${stockQuantity},
        min_stock_alert = ${minStockAlert},
        status = ${status},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING
        id, sku, name, slug, category, description,
        unit_price, stock_quantity, min_stock_alert, status,
        created_at, updated_at
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Producto no encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ product: rows[0] });
  } catch (err: unknown) {
    const pgError = err as { code?: string };
    if (pgError?.code === '23505') {
      return NextResponse.json(
        { error: 'Ya existe otro producto con ese SKU.' },
        { status: 409 }
      );
    }
    console.error('[ADMIN_PRODUCT_PATCH_ERROR]', err);
    return NextResponse.json(
      { error: 'No se pudo actualizar el producto.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      DELETE FROM products
      WHERE id = ${id}
      RETURNING id
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Producto no encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ deletedId: id });
  } catch (err) {
    console.error('[ADMIN_PRODUCT_DELETE_ERROR]', err);
    return NextResponse.json(
      { error: 'No se pudo eliminar el producto.' },
      { status: 500 }
    );
  }
}