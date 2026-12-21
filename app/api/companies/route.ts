import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getPgErrorCode, isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'CTO', 'SOPORTE_TECNICO', 'VENTAS', 'DESARROLLADOR'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'SOPORTE_TECNICO', 'VENTAS', 'COO'];
const COMPANY_TYPES = new Set(['EMPRESA', 'PERSONA_NATURAL', 'INTERNA']);

export async function GET() {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const rows = await sql`
      SELECT
        id, company_type, nit_or_document, name, contact_name,
        contact_email, contact_phone, address, city, notes, is_active,
        created_at, updated_at
      FROM companies
      ORDER BY (company_type = 'INTERNA') DESC, name ASC
      LIMIT 200
    `;
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_COMPANIES_GET]', err);
    return NextResponse.json({ error: 'Error al consultar empresas.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const companyType = String(body.company_type ?? 'EMPRESA').toUpperCase();
    const name = String(body.name ?? '').trim();
    const nitOrDocument = body.nit_or_document ? String(body.nit_or_document).trim() : null;

    if (!COMPANY_TYPES.has(companyType)) {
      return NextResponse.json({ error: 'Tipo de empresa inválido.' }, { status: 400 });
    }
    if (!name) {
      return NextResponse.json({ error: 'El nombre o razón social es obligatorio.' }, { status: 400 });
    }

    const rows = await sql`
      INSERT INTO companies (
        company_type, nit_or_document, name, contact_name,
        contact_email, contact_phone, address, city, notes, created_by
      )
      VALUES (
        ${companyType},
        ${nitOrDocument},
        ${name},
        ${body.contact_name ? String(body.contact_name).trim() : null},
        ${body.contact_email ? String(body.contact_email).trim() : null},
        ${body.contact_phone ? String(body.contact_phone).trim() : null},
        ${body.address ? String(body.address).trim() : null},
        ${body.city ? String(body.city).trim() : null},
        ${body.notes ? String(body.notes).trim() : null},
        ${session.sub}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    if (getPgErrorCode(err) === '23505') {
      return NextResponse.json({ error: 'Ya existe una empresa con ese NIT o documento.' }, { status: 409 });
    }
    console.error('[API_COMPANIES_POST]', err);
    return NextResponse.json({ error: 'Error al crear la empresa.' }, { status: 500 });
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
    const name = String(body.name ?? '').trim();
    if (!name) {
      return NextResponse.json({ error: 'El nombre es obligatorio.' }, { status: 400 });
    }

    const rows = await sql`
      UPDATE companies
      SET
        name = ${name},
        contact_name = ${body.contact_name ? String(body.contact_name).trim() : null},
        contact_email = ${body.contact_email ? String(body.contact_email).trim() : null},
        contact_phone = ${body.contact_phone ? String(body.contact_phone).trim() : null},
        address = ${body.address ? String(body.address).trim() : null},
        city = ${body.city ? String(body.city).trim() : null},
        notes = ${body.notes ? String(body.notes).trim() : null},
        is_active = ${typeof body.is_active === 'boolean' ? body.is_active : true}
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Empresa no encontrada.' }, { status: 404 });
    }
    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_COMPANIES_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar la empresa.' }, { status: 500 });
  }
}