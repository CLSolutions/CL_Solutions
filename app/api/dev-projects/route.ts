import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'CTO', 'DESARROLLADOR'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'CTO', 'DESARROLLADOR'];
const ENVIRONMENTS = new Set(['DEV', 'STAGING', 'PROD']);
const STATUSES = new Set([
  'PLANIFICADO',
  'EN_DESARROLLO',
  'EN_REVISION',
  'DESPLEGADO',
  'PAUSADO',
]);

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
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
              p.*,
              c.name AS company_name,
              u.full_name AS lead_name
            FROM dev_projects p
            LEFT JOIN companies c ON c.id = p.company_id
            LEFT JOIN users u ON u.id = p.lead_user_id
            WHERE p.status = ${status}
            ORDER BY p.created_at DESC
            LIMIT 200
          `
        : await sql`
            SELECT
              p.*,
              c.name AS company_name,
              u.full_name AS lead_name
            FROM dev_projects p
            LEFT JOIN companies c ON c.id = p.company_id
            LEFT JOIN users u ON u.id = p.lead_user_id
            ORDER BY p.created_at DESC
            LIMIT 200
          `;

    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('[API_DEV_PROJECTS_GET]', err);
    return NextResponse.json({ error: 'Error al consultar proyectos.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireApiRole(WRITE_ROLES);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const repositoryUrl = body.repository_url ? String(body.repository_url).trim() : null;
    const environment = String(body.environment ?? 'DEV').toUpperCase();
    const status = String(body.status ?? 'PLANIFICADO').toUpperCase();
    const mainBranch = String(body.main_branch ?? 'main').trim() || 'main';
    const currentVersion = body.current_version ? String(body.current_version).trim() : null;
    const targetDate = body.target_date ? String(body.target_date).trim() : null;
    const technicalNotes = body.technical_notes ? String(body.technical_notes).trim() : null;
    const companyId = body.company_id && isValidUuid(body.company_id) ? body.company_id : null;
    const leadUserId =
      body.lead_user_id && isValidUuid(body.lead_user_id) ? body.lead_user_id : session.sub;

    if (!name) {
      return NextResponse.json({ error: 'El nombre del proyecto es obligatorio.' }, { status: 400 });
    }
    if (repositoryUrl && !isSafeHttpUrl(repositoryUrl)) {
      return NextResponse.json(
        { error: 'La URL del repositorio debe iniciar con http:// o https://.' },
        { status: 400 }
      );
    }
    if (!ENVIRONMENTS.has(environment) || !STATUSES.has(status)) {
      return NextResponse.json({ error: 'Entorno o estado inválido.' }, { status: 400 });
    }

    const rows = await sql`
      INSERT INTO dev_projects (
        name, company_id, repository_url, environment, status,
        main_branch, current_version, target_date, lead_user_id, technical_notes
      )
      VALUES (
        ${name},
        ${companyId},
        ${repositoryUrl},
        ${environment},
        ${status},
        ${mainBranch},
        ${currentVersion},
        ${targetDate},
        ${leadUserId},
        ${technicalNotes}
      )
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    console.error('[API_DEV_PROJECTS_POST]', err);
    return NextResponse.json({ error: 'Error al registrar el proyecto.' }, { status: 500 });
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

    const hasEnv = body.environment !== undefined;
    const environment = hasEnv ? String(body.environment).toUpperCase() : null;
    if (hasEnv && !ENVIRONMENTS.has(environment as string)) {
      return NextResponse.json({ error: 'Entorno inválido.' }, { status: 400 });
    }

    const currentVersion =
      body.current_version !== undefined ? String(body.current_version).trim() || null : null;

    const rows = await sql`
      UPDATE dev_projects
      SET
        status = COALESCE(${status}, status),
        environment = COALESCE(${environment}, environment),
        current_version = COALESCE(${currentVersion}, current_version),
        updated_at = NOW()
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Proyecto no encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_DEV_PROJECTS_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el proyecto.' }, { status: 500 });
  }
}