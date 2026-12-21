import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'CTO', 'DESARROLLADOR'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'CTO'];
const SYSTEM_TYPES = new Set(['API', 'BD', 'INFRA', 'SEGURIDAD', 'APP', 'INTEGRACION']);
const CRITICALITIES = new Set(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']);
const HEALTH_STATUSES = new Set(['ESTABLE', 'DEGRADADO', 'CAIDO', 'MANTENIMIENTO']);

export async function GET(req: NextRequest) {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const health = req.nextUrl.searchParams.get('health_status')?.toUpperCase();

    const rows =
      health && HEALTH_STATUSES.has(health)
        ? await sql`
            SELECT
              t.*,
              u.full_name AS owner_name
            FROM tech_registry t
            LEFT JOIN users u ON u.id = t.owner_user_id
            WHERE t.health_status = ${health}
            ORDER BY t.created_at DESC
            LIMIT 200
          `
        : await sql`
            SELECT
              t.*,
              u.full_name AS owner_name
            FROM tech_registry t
            LEFT JOIN users u ON u.id = t.owner_user_id
            ORDER BY t.created_at DESC
            LIMIT 200
          `;

    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_CTO_ARCHITECTURE_GET]', err);
    return NextResponse.json({ error: 'Error al consultar el registro técnico.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const systemName = String(body.system_name ?? '').trim();
    const systemType = String(body.system_type ?? 'APP').toUpperCase();
    const stack = body.stack ? String(body.stack).trim() : null;
    const criticality = String(body.criticality ?? 'MEDIA').toUpperCase();
    const healthStatus = String(body.health_status ?? 'ESTABLE').toUpperCase();
    const lastReviewDate = body.last_review_date ? String(body.last_review_date).trim() : null;
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!systemName) {
      return NextResponse.json(
        { error: 'El nombre del sistema o servicio es obligatorio.' },
        { status: 400 }
      );
    }
    if (
      !SYSTEM_TYPES.has(systemType) ||
      !CRITICALITIES.has(criticality) ||
      !HEALTH_STATUSES.has(healthStatus)
    ) {
      return NextResponse.json(
        { error: 'Tipo, criticidad o estado de salud inválido.' },
        { status: 400 }
      );
    }

    const rows = await sql`
      INSERT INTO tech_registry (
        system_name, system_type, stack, criticality, health_status,
        last_review_date, owner_user_id, notes
      )
      VALUES (
        ${systemName},
        ${systemType},
        ${stack},
        ${criticality},
        ${healthStatus},
        ${lastReviewDate},
        ${session.sub},
        ${notes}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    console.error('[API_CTO_ARCHITECTURE_POST]', err);
    return NextResponse.json({ error: 'Error al registrar el sistema.' }, { status: 500 });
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

    const hasHealth = body.health_status !== undefined;
    const healthStatus = hasHealth ? String(body.health_status).toUpperCase() : null;
    if (hasHealth && !HEALTH_STATUSES.has(healthStatus as string)) {
      return NextResponse.json({ error: 'Estado de salud inválido.' }, { status: 400 });
    }

    const hasCrit = body.criticality !== undefined;
    const criticality = hasCrit ? String(body.criticality).toUpperCase() : null;
    if (hasCrit && !CRITICALITIES.has(criticality as string)) {
      return NextResponse.json({ error: 'Criticidad inválida.' }, { status: 400 });
    }

    const lastReviewDate =
      body.last_review_date !== undefined ? String(body.last_review_date).trim() || null : null;

    const rows = await sql`
      UPDATE tech_registry
      SET
        health_status = COALESCE(${healthStatus}, health_status),
        criticality = COALESCE(${criticality}, criticality),
        last_review_date = COALESCE(${lastReviewDate}, last_review_date),
        updated_at = NOW()
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Sistema no encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_CTO_ARCHITECTURE_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el sistema.' }, { status: 500 });
  }
}