import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getPgErrorCode, isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = [
  'ADMIN',
  'CEO',
  'COO',
  'CTO',
  'MARKETING',
  'VENTAS',
  'SOPORTE_TECNICO',
  'DESARROLLADOR',
];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'MARKETING', 'COO'];
const CATEGORIES = new Set([
  'SOPORTE_TI',
  'MANTENIMIENTO',
  'REDES',
  'DESARROLLO',
  'CONSULTORIA',
  'CLOUD',
  'SEGURIDAD',
  'OTRO',
]);

function toSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function GET() {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const rows = await sql`
      SELECT
        id, slug, name, category, short_description, full_description,
        base_price, is_featured, is_active, sort_order, created_at, updated_at
      FROM services
      ORDER BY sort_order ASC, name ASC
      LIMIT 200
    `;
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_SERVICES_GET]', err);
    return NextResponse.json({ error: 'Error al consultar servicios.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const slug = toSlug(body.slug ? String(body.slug) : name);
    const category = String(body.category ?? 'SOPORTE_TI').toUpperCase();
    const shortDescription = body.short_description
      ? String(body.short_description).trim()
      : null;
    const fullDescription = body.full_description ? String(body.full_description).trim() : null;
    const basePrice = Number(body.base_price ?? 0);
    const sortOrder = Number(body.sort_order ?? 0);
    const isFeatured = Boolean(body.is_featured);
    const isActive = body.is_active === undefined ? true : Boolean(body.is_active);

    if (!name || !slug) {
      return NextResponse.json(
        { error: 'El nombre del servicio es obligatorio.' },
        { status: 400 }
      );
    }
    if (!CATEGORIES.has(category)) {
      return NextResponse.json({ error: 'Categoría de servicio inválida.' }, { status: 400 });
    }
    if (!Number.isFinite(basePrice) || basePrice < 0 || !Number.isInteger(sortOrder)) {
      return NextResponse.json(
        { error: 'Precio base o orden inválido.' },
        { status: 400 }
      );
    }

    const rows = await sql`
      INSERT INTO services (
        slug, name, category, short_description, full_description,
        base_price, is_featured, is_active, sort_order, created_by
      )
      VALUES (
        ${slug},
        ${name},
        ${category},
        ${shortDescription},
        ${fullDescription},
        ${basePrice},
        ${isFeatured},
        ${isActive},
        ${sortOrder},
        ${session.sub}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    if (getPgErrorCode(err) === '23505') {
      return NextResponse.json(
        { error: 'Ya existe un servicio con ese slug/nombre.' },
        { status: 409 }
      );
    }
    console.error('[API_SERVICES_POST]', err);
    return NextResponse.json({ error: 'Error al crear el servicio.' }, { status: 500 });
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

    const isActive = typeof body.is_active === 'boolean' ? body.is_active : null;
    const isFeatured = typeof body.is_featured === 'boolean' ? body.is_featured : null;
    const hasPrice = body.base_price !== undefined;
    const basePrice = hasPrice ? Number(body.base_price) : null;

    if (hasPrice && (!Number.isFinite(basePrice) || (basePrice as number) < 0)) {
      return NextResponse.json({ error: 'Precio base inválido.' }, { status: 400 });
    }

    const rows = await sql`
      UPDATE services
      SET
        is_active = COALESCE(${isActive}, is_active),
        is_featured = COALESCE(${isFeatured}, is_featured),
        base_price = COALESCE(${basePrice}, base_price),
        updated_at = NOW()
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Servicio no encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_SERVICES_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el servicio.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { response } = await requireApiRole(WRITE_ROLES);
  if (response) return response;

  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });
    }

    const rows = await sql`
      DELETE FROM services WHERE id = ${id} RETURNING id
    `;
    if (!rows[0]) {
      return NextResponse.json({ error: 'Servicio no encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[API_SERVICES_DELETE]', err);
    return NextResponse.json({ error: 'Error al eliminar el servicio.' }, { status: 500 });
  }
}