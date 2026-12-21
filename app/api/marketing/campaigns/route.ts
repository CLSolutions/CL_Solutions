import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'MARKETING', 'VENTAS'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'MARKETING', 'COO'];
const CHANNELS = new Set(['EMAIL', 'REDES', 'WEB', 'EVENTO', 'PAUTA', 'OTRO']);
const STATUSES = new Set(['BORRADOR', 'ACTIVA', 'PAUSADA', 'FINALIZADA']);

export async function GET(req: NextRequest) {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const status = req.nextUrl.searchParams.get('status')?.toUpperCase();

    const rows =
      status && STATUSES.has(status)
        ? await sql`
            SELECT
              m.*,
              u.full_name AS owner_name
            FROM marketing_campaigns m
            LEFT JOIN users u ON u.id = m.owner_user_id
            WHERE m.status = ${status}
            ORDER BY m.created_at DESC
            LIMIT 200
          `
        : await sql`
            SELECT
              m.*,
              u.full_name AS owner_name
            FROM marketing_campaigns m
            LEFT JOIN users u ON u.id = m.owner_user_id
            ORDER BY m.created_at DESC
            LIMIT 200
          `;

    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_MARKETING_CAMPAIGNS_GET]', err);
    return NextResponse.json({ error: 'Error al consultar campañas.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const channel = String(body.channel ?? 'REDES').toUpperCase();
    const objective = body.objective ? String(body.objective).trim() : null;
    const budget = Number(body.budget ?? 0);
    const spent = Number(body.spent ?? 0);
    const leadsGenerated = Number(body.leads_generated ?? 0);
    const status = String(body.status ?? 'BORRADOR').toUpperCase();
    const startDate = body.start_date ? String(body.start_date).trim() : null;
    const endDate = body.end_date ? String(body.end_date).trim() : null;

    if (!name) {
      return NextResponse.json({ error: 'El nombre de la campaña es obligatorio.' }, { status: 400 });
    }
    if (!CHANNELS.has(channel) || !STATUSES.has(status)) {
      return NextResponse.json({ error: 'Canal o estado inválido.' }, { status: 400 });
    }
    if (
      !Number.isFinite(budget) || budget < 0 ||
      !Number.isFinite(spent) || spent < 0 ||
      !Number.isInteger(leadsGenerated) || leadsGenerated < 0
    ) {
      return NextResponse.json(
        { error: 'Presupuesto, gasto y leads deben ser valores mayores o iguales a 0.' },
        { status: 400 }
      );
    }
    if (startDate && endDate && endDate < startDate) {
      return NextResponse.json(
        { error: 'La fecha de fin no puede ser anterior a la fecha de inicio.' },
        { status: 400 }
      );
    }

    const rows = await sql`
      INSERT INTO marketing_campaigns (
        name, channel, objective, budget, spent, leads_generated,
        status, start_date, end_date, owner_user_id
      )
      VALUES (
        ${name},
        ${channel},
        ${objective},
        ${budget},
        ${spent},
        ${leadsGenerated},
        ${status},
        ${startDate},
        ${endDate},
        ${session.sub}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    console.error('[API_MARKETING_CAMPAIGNS_POST]', err);
    return NextResponse.json({ error: 'Error al crear la campaña.' }, { status: 500 });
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

    const hasStatus = body.status !== undefined;
    const status = hasStatus ? String(body.status).toUpperCase() : null;
    if (hasStatus && !STATUSES.has(status as string)) {
      return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 });
    }

    const hasSpent = body.spent !== undefined;
    const spent = hasSpent ? Number(body.spent) : null;
    if (hasSpent && (!Number.isFinite(spent) || (spent as number) < 0)) {
      return NextResponse.json({ error: 'Gasto inválido.' }, { status: 400 });
    }

    const hasLeads = body.leads_generated !== undefined;
    const leadsGenerated = hasLeads ? Number(body.leads_generated) : null;
    if (hasLeads && (!Number.isInteger(leadsGenerated) || (leadsGenerated as number) < 0)) {
      return NextResponse.json({ error: 'Cantidad de leads inválida.' }, { status: 400 });
    }

    const rows = await sql`
      UPDATE marketing_campaigns
      SET
        status = COALESCE(${status}, status),
        spent = COALESCE(${spent}, spent),
        leads_generated = COALESCE(${leadsGenerated}, leads_generated),
        updated_at = NOW()
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Campaña no encontrada.' }, { status: 404 });
    }

    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_MARKETING_CAMPAIGNS_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar la campaña.' }, { status: 500 });
  }
}