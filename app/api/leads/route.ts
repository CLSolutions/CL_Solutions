import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'VENTAS'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'VENTAS'];
const STAGES = new Set([
  'PROSPECTO',
  'CONTACTADO',
  'COTIZADO',
  'NEGOCIACION',
  'GANADO',
  'PERDIDO',
]);

export async function GET(req: NextRequest) {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const stage = req.nextUrl.searchParams.get('stage')?.toUpperCase();

    const rows =
      stage && STAGES.has(stage)
        ? await sql`
            SELECT
              l.id,
              l.owner_id,
              l.company_name,
              l.contact_email,
              l.stage,
              l.estimated_value,
              l.created_at,
              l.updated_at,
              u.full_name AS owner_name
            FROM leads l
            LEFT JOIN users u ON u.id = l.owner_id
            WHERE l.stage = ${stage}
            ORDER BY l.created_at DESC
            LIMIT 200
          `
        : await sql`
            SELECT
              l.id,
              l.owner_id,
              l.company_name,
              l.contact_email,
              l.stage,
              l.estimated_value,
              l.created_at,
              l.updated_at,
              u.full_name AS owner_name
            FROM leads l
            LEFT JOIN users u ON u.id = l.owner_id
            ORDER BY l.created_at DESC
            LIMIT 200
          `;

    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_LEADS_GET]', err);
    return NextResponse.json({ error: 'Error al consultar prospectos.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const companyName = String(body.company_name ?? '').trim();
    const contactEmail = String(body.contact_email ?? '').trim().toLowerCase();
    const stage = String(body.stage ?? 'PROSPECTO').toUpperCase();
    const estimatedValue = Number(body.estimated_value ?? 0);

    if (!companyName || !contactEmail) {
      return NextResponse.json(
        { error: 'La empresa y el correo de contacto son obligatorios.' },
        { status: 400 }
      );
    }
    if (!STAGES.has(stage)) {
      return NextResponse.json({ error: 'Etapa comercial inválida.' }, { status: 400 });
    }
    if (!Number.isFinite(estimatedValue) || estimatedValue < 0) {
      return NextResponse.json(
        { error: 'El valor estimado debe ser un número mayor o igual a 0.' },
        { status: 400 }
      );
    }

    const rows = await sql`
      INSERT INTO leads (
        owner_id,
        company_name,
        contact_email,
        stage,
        estimated_value
      )
      VALUES (
        ${session.sub},
        ${companyName},
        ${contactEmail},
        ${stage},
        ${estimatedValue}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    console.error('[API_LEADS_POST]', err);
    return NextResponse.json({ error: 'Error al registrar el prospecto.' }, { status: 500 });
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

    const stage = String(body.stage ?? '').toUpperCase();
    if (!STAGES.has(stage)) {
      return NextResponse.json({ error: 'Etapa comercial inválida.' }, { status: 400 });
    }

    const hasValue = body.estimated_value !== undefined;
    const estimatedValue = hasValue ? Number(body.estimated_value) : null;
    if (hasValue && (!Number.isFinite(estimatedValue) || (estimatedValue as number) < 0)) {
      return NextResponse.json({ error: 'Valor estimado inválido.' }, { status: 400 });
    }

    const rows = await sql`
      UPDATE leads
      SET
        stage = ${stage},
        estimated_value = COALESCE(${estimatedValue}, estimated_value),
        updated_at = NOW()
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Prospecto no encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_LEADS_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el prospecto.' }, { status: 500 });
  }
}