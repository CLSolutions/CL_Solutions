import { neon } from '@neondatabase/serverless';
import { encryptSecret, generateTotpSecret, hashPassword } from '../lib/auth/crypto';

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const nombre = process.env.ADMIN_NOMBRE?.trim() ?? 'Administrador';
  const apellido = process.env.ADMIN_APELLIDO?.trim() ?? 'CL Solutions';
  const tipoDocumento = process.env.ADMIN_TIPO_DOCUMENTO?.trim().toUpperCase() ?? 'CC';
  const documento = process.env.ADMIN_DOCUMENTO?.trim().replace(/[\s.-]/g, '').toUpperCase();

  if (!databaseUrl) {
    throw new Error('Falta DATABASE_URL en las variables de entorno.');
  }
  if (!email || !password || !documento) {
    throw new Error('Faltan ADMIN_EMAIL, ADMIN_PASSWORD o ADMIN_DOCUMENTO.');
  }

  const sql = neon(databaseUrl);

  const roleRows = await sql`
    SELECT id, code, requires_2fa FROM roles WHERE code = 'ADMIN' LIMIT 1
  `;
  const adminRole = roleRows[0];
  if (!adminRole) {
    throw new Error("No existe el rol 'ADMIN' en la tabla roles.");
  }

  const existing = await sql`
    SELECT id FROM users
    WHERE LOWER(email) = ${email}
       OR (tipo_documento = ${tipoDocumento} AND documento = ${documento})
    LIMIT 1
  `;

  if (existing.length > 0) {
    console.log(`[SEED] El usuario ADMIN ya existe (id=${existing[0].id}). No se realizaron cambios.`);
    return;
  }

  const passwordHash = await hashPassword(password);
  const totpSecret = generateTotpSecret();
  const totpSecretEnc = encryptSecret(totpSecret);

  const inserted = await sql`
    INSERT INTO users (
      nombre,
      apellido,
      tipo_documento,
      documento,
      email,
      password_hash,
      is_active,
      two_factor_enabled,
      two_factor_secret_enc
    )
    VALUES (
      ${nombre},
      ${apellido},
      ${tipoDocumento},
      ${documento},
      ${email},
      ${passwordHash},
      TRUE,
      ${Boolean(adminRole.requires_2fa)},
      ${totpSecretEnc}
    )
    RETURNING id, full_name
  `;

  const userId = inserted[0].id;

  await sql`
    INSERT INTO user_roles (user_id, role_id)
    VALUES (${userId}, ${adminRole.id})
    ON CONFLICT DO NOTHING
  `;

  console.log('[SEED] Usuario ADMIN creado correctamente.');
  console.log(`  ID:        ${userId}`);
  console.log(`  Nombre:    ${inserted[0].full_name}`);
  console.log(`  Email:     ${email}`);
  console.log(`  Documento: ${tipoDocumento} ${documento}`);
  console.log(`  2FA Key:   ${totpSecret}`);
  console.log(
    `  otpauth:   otpauth://totp/CL%20Solutions:${encodeURIComponent(email)}?secret=${totpSecret}&issuer=CL%20Solutions`
  );
}

main().catch((err) => {
  console.error('[SEED_ERROR]', err);
  process.exitCode = 1;
});