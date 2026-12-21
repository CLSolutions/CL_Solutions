import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getPgErrorCode, isValidUuid, requireApiRole } from '@/lib/auth/api-guard';
import { encryptSecret, generateTotpSecret, hashPassword } from '@/lib/auth/crypto';
import { evaluatePasswordStrength } from '@/lib/auth/password-policy';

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

export async function POST(req: NextRequest) {
  const { response } = await requireApiRole(['ADMIN']);
  if (response) return response;

  let createdUserId: string | null = null;

  try {
    const body = await req.json();
    const nombre = String(body.nombre ?? '').trim();
    const apellido = String(body.apellido ?? '').trim();
    const tipoDocumento = String(body.tipoDocumento ?? body.tipo_documento ?? 'CC').toUpperCase();
    const documento = String(body.documento ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const roleCode = String(body.roleCode ?? body.role_code ?? '').trim().toUpperCase();

    if (!nombre || !apellido || !documento || !email || !password || !roleCode) {
      return NextResponse.json(
        { error: 'Todos los campos son obligatorios.' },
        { status: 400 }
      );
    }

    if (!DOC_TYPES.has(tipoDocumento)) {
      return NextResponse.json({ error: 'Tipo de documento inválido.' }, { status: 400 });
    }

    const strength = evaluatePasswordStrength(password);
    if (!strength.valid) {
      return NextResponse.json(
        { error: strength.errorMessage ?? 'La contraseña no cumple la política de seguridad.' },
        { status: 400 }
      );
    }

    const roleRows = await sql`
      SELECT id, code, name, requires_2fa
      FROM roles
      WHERE code = ${roleCode}
      LIMIT 1
    `;
    const role = roleRows[0] as
      | { id: string; code: string; name: string; requires_2fa: boolean }
      | undefined;

    if (!role) {
      return NextResponse.json({ error: 'El rol seleccionado no existe.' }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const requires2fa = Boolean(role.requires_2fa);
    let plainTotpSecret: string | null = null;
    let encryptedTotpSecret: string | null = null;

    if (requires2fa) {
      plainTotpSecret = generateTotpSecret();
      encryptedTotpSecret = encryptSecret(plainTotpSecret);
    }

    const fullName = `${nombre} ${apellido}`.trim();

    const userRows = await sql`
      INSERT INTO users (
        nombre,
        apellido,
        full_name,
        email,
        tipo_documento,
        documento,
        password_hash,
        is_active,
        two_factor_enabled,
        two_factor_secret_enc,
        failed_login_attempts
      )
      VALUES (
        ${nombre},
        ${apellido},
        ${fullName},
        ${email},
        ${tipoDocumento},
        ${documento},
        ${passwordHash},
        TRUE,
        ${requires2fa},
        ${encryptedTotpSecret},
        0
      )
      RETURNING
        id,
        nombre,
        apellido,
        full_name,
        email,
        tipo_documento,
        documento,
        is_active,
        two_factor_enabled,
        created_at
    `;

    const createdUser = userRows[0];
    createdUserId = createdUser.id as string;

    await sql`
      INSERT INTO user_roles (user_id, role_id)
      VALUES (${createdUserId}, ${role.id})
    `;

    const twoFactorSetup = plainTotpSecret
      ? {
          secret: plainTotpSecret,
          otpauthUrl: `otpauth://totp/${encodeURIComponent(
            `CL Solutions:${email}`
          )}?secret=${plainTotpSecret}&issuer=${encodeURIComponent('CL Solutions')}`,
        }
      : null;

    return NextResponse.json(
      {
        user: {
          ...createdUser,
          role_code: role.code,
          role_name: role.name,
          requires_2fa: role.requires_2fa,
        },
        twoFactorSetup,
      },
      { status: 201 }
    );
  } catch (err) {
    if (createdUserId) {
      await sql`DELETE FROM users WHERE id = ${createdUserId}`.catch(() => undefined);
    }
    if (getPgErrorCode(err) === '23505') {
      return NextResponse.json(
        { error: 'El correo electrónico o el documento ya están registrados.' },
        { status: 409 }
      );
    }
    console.error('[API_ADMIN_USERS_POST]', err);
    return NextResponse.json({ error: 'Error al crear el usuario.' }, { status: 500 });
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