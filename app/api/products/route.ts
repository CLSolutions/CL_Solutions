import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getPgErrorCode, isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'CTO', 'VENTAS', 'SOPORTE_TECNICO'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'COO', 'CTO'];
const PRODUCT_STATUS = new Set(['ACTIVO', 'INACTIVO', 'AGOTADO', 'DESCONTINUADO']);

function toSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function GET(req: NextRequest) {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const status = req.nextUrl.searchParams.get('status')?.toUpperCase();

    const rows =
      status && PRODUCT_STATUS.has(status)
        ? await sql`
            SELECT
              id, sku, name, slug, category, description,
              unit_price, stock_quantity, min_stock_alert, status,
              created_at, updated_at
            FROM products
            WHERE status = ${status}
            ORDER BY name ASC
            LIMIT 200
          `
        : await sql`
            SELECT
              id, sku, name, slug, category, description,
              unit_price, stock_quantity, min_stock_alert, status,
              created_at, updated_at
            FROM products
            ORDER BY name ASC
            LIMIT 200
          `;

    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_PRODUCTS_GET]', err);
    return NextResponse.json({ error: 'Error al consultar el inventario.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { response } = await requireApiRole(WRITE_ROLES);
  if (response) return response;

  try {
    const body = await req.json();
    const sku = String(body.sku ?? '').trim().toUpperCase();
    const name = String(body.name ?? '').trim();
    const rawSlug = body.slug ? String(body.slug) : name;
    const slug = toSlug(rawSlug);
    const category = String(body.category ?? 'GENERAL').trim();
    const description = body.description ? String(body.description).trim() : null;
    const unitPrice = Number(body.unit_price ?? 0);
    const stockQuantity = Number(body.stock_quantity ?? 0);
    const minStockAlert = Number(body.min_stock_alert ?? 5);
    const status = String(body.status ?? 'ACTIVO').toUpperCase();

    if (!sku || !name || !slug) {
      return NextResponse.json(
        { error: 'SKU y nombre del producto son obligatorios.' },
        { status: 400 }
      );
    }
    if (!PRODUCT_STATUS.has(status)) {
      return NextResponse.json({ error: 'Estado de producto inválido.' }, { status: 400 });
    }
    if (
      !Number.isFinite(unitPrice) || unitPrice < 0 ||
      !Number.isInteger(stockQuantity) || stockQuantity < 0 ||
      !Number.isInteger(minStockAlert) || minStockAlert < 0
    ) {
      return NextResponse.json(
        { error: 'Precio, stock y alerta mínima deben ser valores numéricos mayores o iguales a 0.' },
        { status: 400 }
      );
    }

    const rows = await sql`
      INSERT INTO products (
        sku, name, slug, category, description,
        unit_price, stock_quantity, min_stock_alert, status
      )
      VALUES (
        ${sku},
        ${name},
        ${slug},
        ${category},
        ${description},
        ${unitPrice},
        ${stockQuantity},
        ${minStockAlert},
        ${status}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    if (getPgErrorCode(err) === '23505') {
      return NextResponse.json(
        { error: 'Ya existe un producto con ese SKU o slug.' },
        { status: 409 }
      );
    }
    console.error('[API_PRODUCTS_POST]', err);
    return NextResponse.json({ error: 'Error al registrar el producto.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const { response } = await requireApiRole(WRITE_ROLES);
  if (response) return response;

  try {
    const body = await req.json();
    if (!isValidUuid(body.id)) {
      return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });
    }

    const hasStock = body.stock_quantity !== undefined;
    const stockQuantity = hasStock ? Number(body.stock_quantity) : null;
    if (hasStock && (!Number.isInteger(stockQuantity) || (stockQuantity as number) < 0)) {
      return NextResponse.json({ error: 'Stock inválido.' }, { status: 400 });
    }

    const hasStatus = body.status !== undefined;
    const status = hasStatus ? String(body.status).toUpperCase() : null;
    if (hasStatus && !PRODUCT_STATUS.has(status as string)) {
      return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 });
    }

    const hasPrice = body.unit_price !== undefined;
    const unitPrice = hasPrice ? Number(body.unit_price) : null;
    if (hasPrice && (!Number.isFinite(unitPrice) || (unitPrice as number) < 0)) {
      return NextResponse.json({ error: 'Precio inválido.' }, { status: 400 });
    }

    const rows = await sql`
      UPDATE products
      SET
        stock_quantity = COALESCE(${stockQuantity}, stock_quantity),
        status = COALESCE(${status}, status),
        unit_price = COALESCE(${unitPrice}, unit_price),
        updated_at = NOW()
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Producto no encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_PRODUCTS_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el producto.' }, { status: 500 });
  }
}