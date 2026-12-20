import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

const ALLOWED_STATUSES = new Set(['ACTIVO', 'INACTIVO', 'AGOTADO']);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const session = await verifySessionToken(token);
  if (!session || session.role !== 'ADMIN') return null;
  return session;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
  }

  try {
    const sql = neon(process.env.DATABASE_URL!);
    const products = await sql`
      SELECT
        id, sku, name, slug, category, description,
        unit_price, stock_quantity, min_stock_alert, status,
        created_at, updated_at
      FROM products
      ORDER BY created_at DESC
    `;
    return NextResponse.json({ products });
  } catch (err) {
    console.error('[ADMIN_PRODUCTS_GET_ERROR]', err);
    return NextResponse.json(
      { error: 'No se pudo consultar el inventario.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
  }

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

    const slug = `${slugify(name)}-${slugify(sku)}`;
    const sql = neon(process.env.DATABASE_URL!);

    const rows = await sql`
      INSERT INTO products (
        sku, name, slug, category, description,
        unit_price, stock_quantity, min_stock_alert, status
      )
      VALUES (
        ${sku}, ${name}, ${slug}, ${category}, ${description},
        ${unitPrice}, ${stockQuantity}, ${minStockAlert}, ${status}
      )
      RETURNING
        id, sku, name, slug, category, description,
        unit_price, stock_quantity, min_stock_alert, status,
        created_at, updated_at
    `;

    return NextResponse.json({ product: rows[0] }, { status: 201 });
  } catch (err: unknown) {
    const pgError = err as { code?: string };
    if (pgError?.code === '23505') {
      return NextResponse.json(
        { error: 'Ya existe un producto registrado con ese SKU o identificador.' },
        { status: 409 }
      );
    }
    console.error('[ADMIN_PRODUCTS_POST_ERROR]', err);
    return NextResponse.json(
      { error: 'No se pudo registrar el producto.' },
      { status: 500 }
    );
  }
}