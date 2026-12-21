import nodemailer from 'nodemailer';

interface SendPasswordResetParams {
  to: string;
  resetUrl: string;
  ttlMinutes: number;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT ?? '465');
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM?.trim() || user;

  if (!host || !user || !pass || !from || Number.isNaN(port)) {
    return null;
  }

  return {
    host,
    port,
    secure: port === 465,
    user,
    pass,
    from,
  };
}

export async function sendPasswordResetEmail({
  to,
  resetUrl,
  ttlMinutes,
}: SendPasswordResetParams): Promise<void> {
  const config = getSmtpConfig();

  if (!config) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[DEV_PASSWORD_RESET] ${to}: ${resetUrl}`);
      return;
    }
    throw new Error('Configuración SMTP incompleta en entorno de producción.');
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  const text = [
    'CL Solutions — Recuperación de contraseña',
    '',
    'Recibimos una solicitud para restablecer tu contraseña.',
    `Abre el siguiente enlace (válido por ${ttlMinutes} minutos):`,
    resetUrl,
    '',
    'Si no realizaste esta solicitud, puedes ignorar este correo.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <div style="background: #0f2537; padding: 20px; text-align: center; border-radius: 12px 12px 0 0;">
        <h1 style="color: #ffffff; margin: 0; font-size: 20px; letter-spacing: 1px;">CL SOLUTIONS</h1>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 12px 12px;">
        <h2 style="margin-top: 0; font-size: 18px;">Restablece tu contraseña</h2>
        <p style="font-size: 14px; line-height: 1.5; color: #334155;">
          Recibimos una solicitud para restablecer la contraseña de tu cuenta. Haz clic en el botón para continuar. Este enlace expirará en <strong>${ttlMinutes} minutos</strong>.
        </p>
        <p style="text-align: center; margin: 28px 0;">
          <a href="${resetUrl}" style="background: #1d4ed8; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; font-size: 14px; display: inline-block;">
            Restablecer contraseña
          </a>
        </p>
        <p style="font-size: 12px; color: #64748b; word-break: break-all;">
          Si el botón no funciona, copia y pega este enlace en tu navegador:<br />
          ${resetUrl}
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">
          Si no realizaste esta solicitud, ignora este correo; tu contraseña actual no será modificada.
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: config.from,
    to,
    subject: 'Recuperación de contraseña — CL Solutions',
    text,
    html,
  });
}