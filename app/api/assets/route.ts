import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getPgErrorCode, isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'CTO', 'SOPORTE_TECNICO', 'DESARROLLADOR'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'SOPORTE_TECNICO', 'CTO', 'COO'];
const ASSET_TYPES = new Set(['PC', 'LAPTOP', 'IMPRESORA', 'RED', 'SERVIDOR', 'PERIFERICO', 'SOFTWARE', 'OTRO']);
const ASSET_STATUS = new Set(['OPERATIVO', 'EN_MANTENIMIENTO', 'EN_REPARACION', 'DE_BAJA']);
const OWNERSHIP_TYPES = new Set(['INTERNAL', 'EXTERNAL']);

export async function GET(req: NextRequest) {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const companyId = req.nextUrl.searchParams.get('company_id');
    if (companyId && !isValidUuid(companyId)) {
      return NextResponse.json({ error: 'company_id inválido.' }, { status: 400 });
    }

    const rows = companyId
      ? await sql`
          SELECT a.*, c.name AS company_name
          FROM assets a
          LEFT JOIN companies c ON c.id = a.company_id
          WHERE a.company_id = ${companyId}
          ORDER BY a.created_at DESC
          LIMIT 200
        `
      : await sql`
          SELECT a.*, c.name AS company_name
          FROM assets a
          LEFT JOIN companies c ON c.id = a.company_id
          ORDER BY a.created_at DESC
          LIMIT 200
        `;

    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_ASSETS_GET]', err);
    return NextResponse.json({ error: 'Error al consultar equipos.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const assetTag = String(body.asset_tag ?? '').trim().toUpperCase();
    const ownershipType = String(body.ownership_type ?? 'INTERNAL').toUpperCase();
    const assetType = String(body.asset_type ?? 'PC').toUpperCase();
    const status = String(body.status ?? 'OPERATIVO').toUpperCase();
    const location = String(body.location ?? '').trim();
    const companyId = body.company_id && isValidUuid(body.company_id) ? body.company_id : null;

    if (!assetTag || !location) {
      return NextResponse.json({ error: 'Etiqueta del equipo y ubicación son obligatorios.' }, { status: 400 });
    }
    if (!OWNERSHIP_TYPES.has(ownershipType) || !ASSET_TYPES.has(assetType) || !ASSET_STATUS.has(status)) {
      return NextResponse.json({ error: 'Valores de tipo, propiedad o estado inválidos.' }, { status: 400 });
    }

    const rows = await sql`
      INSERT INTO assets (
        asset_tag, ownership_type, company_id, asset_type, brand, model,
        serial_number, specs, location, status, notes, created_by
      )
      VALUES (
        ${assetTag},
        ${ownershipType},
        ${companyId},
        ${assetType},
        ${body.brand ? String(body.brand).trim() : null},
        ${body.model ? String(body.model).trim() : null},
        ${body.serial_number ? String(body.serial_number).trim() : null},
        ${body.specs ? String(body.specs).trim() : null},
        ${location},
        ${status},
        ${body.notes ? String(body.notes).trim() : null},
        ${session.sub}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    if (getPgErrorCode(err) === '23505') {
      return NextResponse.json({ error: 'La etiqueta del equipo o el serial ya están registrados.' }, { status: 409 });
    }
    console.error('[API_ASSETS_POST]', err);
    return NextResponse.json({ error: 'Error al registrar el equipo.' }, { status: 500 });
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
    const status = String(body.status ?? 'OPERATIVO').toUpperCase();
    if (!ASSET_STATUS.has(status)) {
      return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 });
    }

    const rows = await sql`
      UPDATE assets
      SET
        location = ${body.location ? String(body.location).trim() : 'Sin especificar'},
        status = ${status},
        specs = ${body.specs ? String(body.specs).trim() : null},
        notes = ${body.notes ? String(body.notes).trim() : null}
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Equipo no encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_ASSETS_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el equipo.' }, { status: 500 });
  }
}