import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getPgErrorCode, isValidUuid, requireApiRole } from '@/lib/auth/api-guard';

const DOC_TYPES = new Set(['CC', 'CE', 'TI', 'PASS']);

export async function GET() {
  const { response } = await requireApiRole(['ADMIN']);
  if (response) return response;

  try {
    const [users, roles] = await Promise.all([
      sql`
        SELECT
          u.id,
          u.nombre,
          u.apellido,
          u.full_name,
          u.email,
          u.tipo_documento,
          u.documento,
          u.is_active,
          u.two_factor_enabled,
          u.created_at,
          r.code AS role_code,
          r.name AS role_name,
          r.requires_2fa
        FROM users u
        LEFT JOIN user_roles ur ON ur.user_id = u.id
        LEFT JOIN roles r ON r.id = ur.role_id
        ORDER BY u.created_at DESC
        LIMIT 200
      `,
      sql`
        SELECT id, code, name, requires_2fa
        FROM roles
        ORDER BY name ASC
      `,
    ]);

    return NextResponse.json({ items: users, roles });
  } catch (err) {
    console.error('[API_ADMIN_USERS_GET]', err);
    return NextResponse.json({ error: 'Error al consultar usuarios.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const { session, response } = await requireApiRole(['ADMIN']);
  if (response || !session) return response!;

  try {
    const body = await req.json();
    if (!isValidUuid(body.id)) {
      return NextResponse.json({ error: 'ID de usuario inválido.' }, { status: 400 });
    }

    const isSelf = body.id === session.sub;

    // Protección contra autobloqueo
    if (isSelf && body.is_active === false) {
      return NextResponse.json(
        { error: 'No puedes desactivar tu propia cuenta de administrador.' },
        { status: 400 }
      );
    }

    if (isSelf && body.role_code && String(body.role_code).toUpperCase() !== 'ADMIN') {
      return NextResponse.json(
        { error: 'No puedes removerte tu propio rol ADMIN.' },
        { status: 400 }
      );
    }

    // 1. Actualización de estado activo/inactivo o datos personales
    const hasProfileFields =
      body.nombre !== undefined ||
      body.apellido !== undefined ||
      body.email !== undefined ||
      body.tipo_documento !== undefined ||
      body.documento !== undefined;

    if (hasProfileFields) {
      const nombre = String(body.nombre ?? '').trim();
      const apellido = String(body.apellido ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      const tipoDocumento = String(body.tipo_documento ?? 'CC').toUpperCase();
      const documento = String(body.documento ?? '').trim();

      if (!nombre || !apellido || !email || !documento) {
        return NextResponse.json(
          { error: 'Nombre, apellido, correo y documento son obligatorios.' },
          { status: 400 }
        );
      }
      if (!DOC_TYPES.has(tipoDocumento)) {
        return NextResponse.json({ error: 'Tipo de documento inválido.' }, { status: 400 });
      }

      const fullName = `${nombre} ${apellido}`.trim();

      const updated = await sql`
        UPDATE users
        SET
          nombre = ${nombre},
          apellido = ${apellido},
          full_name = ${fullName},
          email = ${email},
          tipo_documento = ${tipoDocumento},
          documento = ${documento},
          is_active = COALESCE(${typeof body.is_active === 'boolean' ? body.is_active : null}, is_active)
        WHERE id = ${body.id}
        RETURNING id
      `;

      if (!updated[0]) {
        return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 });
      }
    } else if (typeof body.is_active === 'boolean') {
      const updated = await sql`
        UPDATE users
        SET is_active = ${body.is_active}
        WHERE id = ${body.id}
        RETURNING id
      `;
      if (!updated[0]) {
        return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 });
      }
    }

    // 2. Cambio de rol si se envió role_code
    if (body.role_code) {
      const roleCode = String(body.role_code).toUpperCase();
      const roleRows = await sql`
        SELECT id, code FROM roles WHERE code = ${roleCode} LIMIT 1
      `;
      if (!roleRows[0]) {
        return NextResponse.json({ error: 'Rol especificado no existe.' }, { status: 400 });
      }

      const roleId = roleRows[0].id as string;
      await sql`DELETE FROM user_roles WHERE user_id = ${body.id}`;
      await sql`
        INSERT INTO user_roles (user_id, role_id)
        VALUES (${body.id}, ${roleId})
      `;
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (getPgErrorCode(err) === '23505') {
      return NextResponse.json(
        { error: 'El correo electrónico o el documento ya están registrados en otra cuenta.' },
        { status: 409 }
      );
    }
    console.error('[API_ADMIN_USERS_PATCH]', err);
    return NextResponse.json({ error: 'Error al actualizar el usuario.' }, { status: 500 });
  }
}