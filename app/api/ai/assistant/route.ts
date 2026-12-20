import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { GoogleGenAI } from '@google/genai';
import { neon } from '@neondatabase/serverless';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

const MAX_MESSAGE_LENGTH = 1500;

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  const session = await verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Sesión inválida.' }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'El servicio de Inteligencia Artificial no está configurado.' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const message = String(body.message ?? '').trim();

    if (!message || message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `El mensaje debe tener entre 1 y ${MAX_MESSAGE_LENGTH} caracteres.` },
        { status: 400 }
      );
    }

    const sql = neon(process.env.DATABASE_URL!);
    let roleContext = '';

    if (
      session.role === 'ADMIN' ||
      session.role === 'CEO' ||
      session.role === 'COO' ||
      session.role === 'CTO'
    ) {
      const [userStats, productStats] = await Promise.all([
        sql`
          SELECT
            COUNT(*)::int AS total_users,
            COUNT(*) FILTER (WHERE is_active = TRUE)::int AS active_users,
            COUNT(*) FILTER (WHERE two_factor_enabled = TRUE)::int AS two_factor_users
          FROM users
        `,
        sql`
          SELECT
            COUNT(*)::int AS total_products,
            COUNT(*) FILTER (WHERE stock_quantity <= min_stock_alert)::int AS low_stock_products
          FROM products
        `.catch(() => [{ total_products: 0, low_stock_products: 0 }]),
      ]);

      const u = userStats[0] ?? { total_users: 0, active_users: 0, two_factor_users: 0 };
      const p = productStats[0] ?? { total_products: 0, low_stock_products: 0 };

      roleContext = `
Contexto operativo real (solo para rol ${session.role}):
- Usuarios totales: ${u.total_users} (activos: ${u.active_users}, con 2FA: ${u.two_factor_users}).
- Productos en inventario: ${p.total_products} (con stock bajo: ${p.low_stock_products}).
Puedes ayudar a redactar informes ejecutivos, analizar estos indicadores, explicar las secciones del panel (/dashboard/admin, /dashboard/admin/usuarios, /dashboard/admin/inventario, /dashboard/admin/backups) y guiar en buenas prácticas de seguridad.`;
    } else if (session.role === 'CLIENTE') {
      roleContext = `
Contexto para CLIENTE:
- Nunca reveles métricas internas ni datos de otros usuarios.
- Orienta al cliente sobre dónde ver productos (/productos), servicios (/servicios), portafolio (/portafolio), solicitar cotizaciones (/contacto) y gestionar su perfil (/dashboard/cliente).`;
    } else {
      roleContext = `
Contexto para rol interno ${session.role}:
- Ayuda al usuario a navegar en su panel (${session.dashboardPath}), consultar guías de ayuda y redactar reportes de su área. No reveles datos sensibles de cuentas ajenas.`;
    }

    const systemInstruction = `
Eres el Asistente Oficial de IA de CL Solutions Portal.
Responde siempre en español claro, formal y profesional.
No mezcles idiomas innecesariamente.
Usuario autenticado: ${session.fullName} (Rol: ${session.role}).
${roleContext}
`.trim();

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: message,
      config: {
        systemInstruction,
        temperature: 0.3,
      },
    });

    return NextResponse.json({
      reply: response.text ?? 'No se pudo generar una respuesta en este momento.',
    });
  } catch (err) {
    console.error('[AI_ASSISTANT_ERROR]', err);
    return NextResponse.json(
      { error: 'Error al comunicarse con el asistente de IA.' },
      { status: 500 }
    );
  }
}