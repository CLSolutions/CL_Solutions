import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getPgErrorCode, isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'CTO', 'SOPORTE_TECNICO'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'SOPORTE_TECNICO', 'COO'];
const MAINT_TYPES = new Set(['PREVENTIVO', 'CORRECTIVO', 'INSTALACION', 'CONFIGURACION', 'DIAGNOSTICO']);
const PRIORITIES = new Set(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']);
const STATUSES = new Set(['ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO']);

function generateMaintenanceCode(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const ts = Date.now().toString().slice(-3);
  return `MNT-${year}-${ts}${suffix}`;
}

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
              c.name AS company_name,
              a.asset_tag,
              a.asset_type,
              a.brand,
              a.model,
              u.full_name AS technician_name
            FROM maintenance_logs m
            LEFT JOIN companies c ON c.id = m.company_id
            LEFT JOIN assets a ON a.id = m.asset_id
            LEFT JOIN users u ON u.id = m.technician_id
            WHERE m.status = ${status}
            ORDER BY m.created_at DESC
            LIMIT 200
          `
        : await sql`
            SELECT
              m.*,
              c.name AS company_name,
              a.asset_tag,
              a.asset_type,
              a.brand,
              a.model,
              u.full_name AS technician_name
            FROM maintenance_logs m
            LEFT JOIN companies c ON c.id = m.company_id
            LEFT JOIN assets a ON a.id = m.asset_id
            LEFT JOIN users u ON u.id = m.technician_id
            ORDER BY m.created_at DESC
            LIMIT 200
          `;

    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_MAINTENANCE_GET]', err);
    return NextResponse.json({ error: 'Error al consultar mantenimientos.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const requesterName = String(body.requester_name ?? '').trim();
    const serviceLocation = String(body.service_location ?? '').trim();
    const problemDescription = String(body.problem_description ?? '').trim();
    const maintenanceType = String(body.maintenance_type ?? 'CORRECTIVO').toUpperCase();
    const priority = String(body.priority ?? 'MEDIA').toUpperCase();
    const status = String(body.status ?? 'ABIERTO').toUpperCase();
    const serviceCost = Number(body.service_cost ?? 0);

    if (!requesterName || !serviceLocation || !problemDescription) {
      return NextResponse.json(
        { error: 'Solicitante, lugar del soporte y descripción del problema son obligatorios.' },
        { status: 400 }
      );
    }
    if (!MAINT_TYPES.has(maintenanceType) || !PRIORITIES.has(priority) || !STATUSES.has(status)) {
      return NextResponse.json({ error: 'Tipo, prioridad o estado inválido.' }, { status: 400 });
    }
    if (!Number.isFinite(serviceCost) || serviceCost < 0) {
      return NextResponse.json({ error: 'El costo del servicio debe ser un número mayor o igual a 0.' }, { status: 400 });
    }

    const companyId = body.company_id && isValidUuid(body.company_id) ? body.company_id : null;
    const assetId = body.asset_id && isValidUuid(body.asset_id) ? body.asset_id : null;
    const technicianId = body.technician_id && isValidUuid(body.technician_id) ? body.technician_id : session.sub;
    const resolvedAt = status === 'RESUELTO' || status === 'CERRADO' ? new Date().toISOString() : null;

    const rows = await sql`
      INSERT INTO maintenance_logs (
        maintenance_code, company_id, asset_id, requester_name, requester_contact,
        technician_id, maintenance_type, priority, status, service_location,
        problem_description, diagnosis, solution_applied, parts_used,
        service_cost, next_maintenance_at, resolved_at, created_by
      )
      VALUES (
        ${generateMaintenanceCode()},
        ${companyId},
        ${assetId},
        ${requesterName},
        ${body.requester_contact ? String(body.requester_contact).trim() : null},
        ${technicianId},
        ${maintenanceType},
        ${priority},
        ${status},
        ${serviceLocation},
        ${problemDescription},
        ${body.diagnosis ? String(body.diagnosis).trim() : null},
        ${body.solution_applied ? String(body.solution_applied).trim() : null},
        ${body.parts_used ? String(body.parts_used).trim() : null},
        ${serviceCost},
        ${body.next_maintenance_at ? String(body.next_maintenance_at) : null},
        ${resolvedAt},
        ${session.sub}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    if (getPgErrorCode(err) === '23505') {
      return NextResponse.json({ error: 'Colisión de código de mantenimiento, intente nuevamente.' }, { status: 409 });
    }
    console.error('[API_MAINTENANCE_POST]', err);
    return NextResponse.json({ error: 'Error al registrar el mantenimiento.' }, { status: 500 });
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
    const status = String(body.status ?? 'EN_PROGRESO').toUpperCase();
    if (!STATUSES.has(status)) {
      return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 });
    }
    const resolvedAt = status === 'RESUELTO' || status === 'CERRADO' ? new Date().toISOString() : null;

    const rows = await sql`
      UPDATE maintenance_logs
      SET
        status = ${status},
        diagnosis = COALESCE(${body.diagnosis ? String(body.diagnosis).trim() : null}, diagnosis),
        solution_applied = COALESCE(${body.solution_applied ? String(body.solution_applied).trim() : null}, solution_applied),
        parts_used = COALESCE(${body.parts_used ? String(body.parts_used).trim() : null}, parts_used),
        resolved_at = COALESCE(${resolvedAt}, resolved_at)
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Registro no encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_MAINTENANCE_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el mantenimiento.' }, { status: 500 });
  }
}