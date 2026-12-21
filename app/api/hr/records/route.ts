import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getPgErrorCode, isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import type { RoleCode } from '@/lib/dashboard/navigation';

const READ_ROLES: RoleCode[] = ['ADMIN', 'CEO', 'COO', 'RRHH'];
const WRITE_ROLES: RoleCode[] = ['ADMIN', 'RRHH'];
const CONTRACT_TYPES = new Set([
  'INDEFINIDO',
  'FIJO',
  'PRESTACION_SERVICIOS',
  'PASANTIA',
]);
const EMPLOYMENT_STATUSES = new Set(['ACTIVO', 'LICENCIA', 'VACACIONES', 'RETIRADO']);

export async function GET(req: NextRequest) {
  const { response } = await requireApiRole(READ_ROLES);
  if (response) return response;

  try {
    const status = req.nextUrl.searchParams.get('status')?.toUpperCase();

    const [records, staffUsers] = await Promise.all([
      status && EMPLOYMENT_STATUSES.has(status)
        ? sql`
            SELECT
              hr.*,
              u.full_name,
              u.email,
              u.documento,
              r.code AS role_code
            FROM hr_records hr
            INNER JOIN users u ON u.id = hr.user_id
            LEFT JOIN user_roles ur ON ur.user_id = u.id
            LEFT JOIN roles r ON r.id = ur.role_id
            WHERE hr.employment_status = ${status}
            ORDER BY hr.created_at DESC
            LIMIT 200
          `
        : sql`
            SELECT
              hr.*,
              u.full_name,
              u.email,
              u.documento,
              r.code AS role_code
            FROM hr_records hr
            INNER JOIN users u ON u.id = hr.user_id
            LEFT JOIN user_roles ur ON ur.user_id = u.id
            LEFT JOIN roles r ON r.id = ur.role_id
            ORDER BY hr.created_at DESC
            LIMIT 200
          `,
      sql`
        SELECT
          u.id,
          u.full_name,
          u.email,
          r.code AS role_code
        FROM users u
        LEFT JOIN user_roles ur ON ur.user_id = u.id
        LEFT JOIN roles r ON r.id = ur.role_id
        WHERE COALESCE(r.code, '') <> 'CLIENTE'
        ORDER BY u.full_name ASC
        LIMIT 200
      `,
    ]);

    return NextResponse.json({ items: records, users: staffUsers });
  } catch (err) {
    console.error('[API_HR_RECORDS_GET]', err);
    return NextResponse.json(
      { error: 'Error al consultar registros de personal.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { response } = await requireApiRole(WRITE_ROLES);
  if (response) return response;

  try {
    const body = await req.json();
    if (!isValidUuid(body.user_id)) {
      return NextResponse.json({ error: 'Debes seleccionar un usuario válido.' }, { status: 400 });
    }

    const jobTitle = String(body.job_title ?? '').trim();
    const department = String(body.department ?? '').trim();
    const contractType = String(body.contract_type ?? 'INDEFINIDO').toUpperCase();
    const hireDate = String(body.hire_date ?? '').trim();
    const workLocation = body.work_location ? String(body.work_location).trim() : null;
    const emergencyContact = body.emergency_contact
      ? String(body.emergency_contact).trim()
      : null;
    const employmentStatus = String(body.employment_status ?? 'ACTIVO').toUpperCase();
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!jobTitle || !department || !hireDate) {
      return NextResponse.json(
        { error: 'Cargo, departamento y fecha de ingreso son obligatorios.' },
        { status: 400 }
      );
    }
    if (!CONTRACT_TYPES.has(contractType) || !EMPLOYMENT_STATUSES.has(employmentStatus)) {
      return NextResponse.json(
        { error: 'Tipo de contrato o estado laboral inválido.' },
        { status: 400 }
      );
    }

    const rows = await sql`
      INSERT INTO hr_records (
        user_id, job_title, department, contract_type, hire_date,
        work_location, emergency_contact, employment_status, notes
      )
      VALUES (
        ${body.user_id},
        ${jobTitle},
        ${department},
        ${contractType},
        ${hireDate},
        ${workLocation},
        ${emergencyContact},
        ${employmentStatus},
        ${notes}
      )
      ON CONFLICT (user_id) DO UPDATE SET
        job_title = EXCLUDED.job_title,
        department = EXCLUDED.department,
        contract_type = EXCLUDED.contract_type,
        hire_date = EXCLUDED.hire_date,
        work_location = EXCLUDED.work_location,
        emergency_contact = EXCLUDED.emergency_contact,
        employment_status = EXCLUDED.employment_status,
        notes = EXCLUDED.notes,
        updated_at = NOW()
      RETURNING *
    `;

    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    if (getPgErrorCode(err) === '23503') {
      return NextResponse.json({ error: 'El usuario seleccionado no existe.' }, { status: 404 });
    }
    console.error('[API_HR_RECORDS_POST]', err);
    return NextResponse.json({ error: 'Error al guardar la ficha laboral.' }, { status: 500 });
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

    const employmentStatus = String(body.employment_status ?? '').toUpperCase();
    if (!EMPLOYMENT_STATUSES.has(employmentStatus)) {
      return NextResponse.json({ error: 'Estado laboral inválido.' }, { status: 400 });
    }

    const rows = await sql`
      UPDATE hr_records
      SET
        employment_status = ${employmentStatus},
        updated_at = NOW()
      WHERE id = ${body.id}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Ficha laboral no encontrada.' }, { status: 404 });
    }

    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    console.error('[API_HR_RECORDS_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el estado laboral.' }, { status: 500 });
  }
}