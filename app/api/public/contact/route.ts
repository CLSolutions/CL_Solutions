import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      companyName?: string;
      contactEmail?: string;
    };

    const companyName = String(body.companyName ?? '').trim();
    const contactEmail = String(body.contactEmail ?? '').trim().toLowerCase();

    if (companyName.length < 2 || companyName.length > 150) {
      return NextResponse.json({ error: 'Nombre o empresa inválido.' }, { status: 400 });
    }

    if (!EMAIL_REGEX.test(contactEmail) || contactEmail.length > 191) {
      return NextResponse.json({ error: 'Correo electrónico inválido.' }, { status: 400 });
    }

    const [created] = await sql`
      INSERT INTO leads (company_name, contact_email, stage, estimated_value)
      VALUES (${companyName}, ${contactEmail}, 'NEW', 0.00)
      RETURNING id
    `;

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (error) {
    console.error('Error al registrar lead:', error);
    return NextResponse.json({ error: 'Error interno al procesar la solicitud.' }, { status: 500 });
  }
}