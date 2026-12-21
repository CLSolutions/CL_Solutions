import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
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
const GALLERY_CATEGORIES = new Set([
  'PROYECTOS',
  'MANTENIMIENTO',
  'REDES',
  'INSTALACIONES',
  'EQUIPOS',
  'EVENTOS',
]);

function isSafeImageUrl(url: string): boolean {
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function GET() {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const rows = await sql`
      SELECT
        g.*,
        s.name AS service_name,
        c.name AS company_name
      FROM gallery_items g
      LEFT JOIN services s ON s.id = g.service_id
      LEFT JOIN companies c ON c.id = g.company_id
      ORDER BY g.sort_order ASC, g.created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_GALLERY_GET]', err);
    return NextResponse.json({ error: 'Error al consultar la galería.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const title = String(body.title ?? '').trim();
    const category = String(body.category ?? 'PROYECTOS').toUpperCase();
    const imageUrl = String(body.image_url ?? '').trim();
    const description = body.description ? String(body.description).trim() : null;
    const serviceId = body.service_id && isValidUuid(body.service_id) ? body.service_id : null;
    const companyId = body.company_id && isValidUuid(body.company_id) ? body.company_id : null;
    const isPublished = body.is_published === undefined ? true : Boolean(body.is_published);
    const sortOrder = Number(body.sort_order ?? 0);

    if (!title || !imageUrl) {
      return NextResponse.json(
        { error: 'El título y la URL de imagen son obligatorios.' },
        { status: 400 }
      );
    }
    if (!GALLERY_CATEGORIES.has(category)) {
      return NextResponse.json({ error: 'Categoría de galería inválida.' }, { status: 400 });
    }
    if (!isSafeImageUrl(imageUrl)) {
      return NextResponse.json(
        { error: 'La URL de imagen debe ser http(s):// o una ruta relativa /...' },
        { status: 400 }
      );
    }
    if (!Number.isInteger(sortOrder)) {
      return NextResponse.json({ error: 'El orden debe ser un entero.' }, { status: 400 });
    }

    const rows = await sql`
      INSERT INTO gallery_items (
        title, category, image_url, description, service_id,
        company_id, is_published, sort_order, created_by
      )
      VALUES (
        ${title},
        ${category},
        ${imageUrl},
        ${description},
        ${serviceId},
        ${companyId},
        ${isPublished},
        ${sortOrder},
        ${session.sub}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    console.error('[API_GALLERY_POST]', err);
    return NextResponse.json({ error: 'Error al agregar elemento a la galería.' }, { status: 500 });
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

    const isPublished = typeof body.is_published === 'boolean' ? body.is_published : null;

    const rows = await sql`
      UPDATE gallery_items
      SET
        is_published = COALESCE(${isPublished}, is_published),
        updated_at = NOW()
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Elemento no encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_GALLERY_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el elemento.' }, { status: 500 });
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
      DELETE FROM gallery_items WHERE id = ${id} RETURNING id
    `;
    if (!rows[0]) {
      return NextResponse.json({ error: 'Elemento no encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[API_GALLERY_DELETE]', err);
    return NextResponse.json({ error: 'Error al eliminar el elemento.' }, { status: 500 });
  }
}