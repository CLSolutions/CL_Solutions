import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'CTO'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'COO'];
const PRIORITIES = new Set(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']);
const STATUSES = new Set(['PENDIENTE', 'EN_PROGRESO', 'COMPLETADA', 'BLOQUEADA']);

export async function GET(req: NextRequest) {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const status = req.nextUrl.searchParams.get('status')?.toUpperCase();

    const rows =
      status && STATUSES.has(status)
        ? await sql`
            SELECT
              o.*,
              u.full_name AS owner_name
            FROM operations_tasks o
            LEFT JOIN users u ON u.id = o.owner_user_id
            WHERE o.status = ${status}
            ORDER BY o.created_at DESC
            LIMIT 200
          `
        : await sql`
            SELECT
              o.*,
              u.full_name AS owner_name
            FROM operations_tasks o
            LEFT JOIN users u ON u.id = o.owner_user_id
            ORDER BY o.created_at DESC
            LIMIT 200
          `;

    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_COO_OPERATIONS_GET]', err);
    return NextResponse.json({ error: 'Error al consultar tareas operativas.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const title = String(body.title ?? '').trim();
    const processArea = String(body.process_area ?? '').trim();
    const slaTarget = body.sla_target ? String(body.sla_target).trim() : null;
    const priority = String(body.priority ?? 'MEDIA').toUpperCase();
    const status = String(body.status ?? 'PENDIENTE').toUpperCase();
    const dueDate = body.due_date ? String(body.due_date).trim() : null;
    const observations = body.observations ? String(body.observations).trim() : null;

    if (!title || !processArea) {
      return NextResponse.json(
        { error: 'El título y el área de proceso son obligatorios.' },
        { status: 400 }
      );
    }
    if (!PRIORITIES.has(priority) || !STATUSES.has(status)) {
      return NextResponse.json({ error: 'Prioridad o estado inválido.' }, { status: 400 });
    }

    const rows = await sql`
      INSERT INTO operations_tasks (
        title, process_area, sla_target, priority, status,
        due_date, owner_user_id, observations
      )
      VALUES (
        ${title},
        ${processArea},
        ${slaTarget},
        ${priority},
        ${status},
        ${dueDate},
        ${session.sub},
        ${observations}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    console.error('[API_COO_OPERATIONS_POST]', err);
    return NextResponse.json({ error: 'Error al crear la tarea operativa.' }, { status: 500 });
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

    const hasPriority = body.priority !== undefined;
    const priority = hasPriority ? String(body.priority).toUpperCase() : null;
    if (hasPriority && !PRIORITIES.has(priority as string)) {
      return NextResponse.json({ error: 'Prioridad inválida.' }, { status: 400 });
    }

    const observations =
      body.observations !== undefined ? String(body.observations).trim() || null : null;

    const rows = await sql`
      UPDATE operations_tasks
      SET
        status = COALESCE(${status}, status),
        priority = COALESCE(${priority}, priority),
        observations = COALESCE(${observations}, observations),
        updated_at = NOW()
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Tarea operativa no encontrada.' }, { status: 404 });
    }

    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_COO_OPERATIONS_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar la tarea operativa.' }, { status: 500 });
  }
}