import { ContactForm } from '@/components/public/ContactForm';

export default function ContactoPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-2">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Contáctanos Hoy Mismo</h1>
          <p className="mt-3 text-slate-600">
            Solicita soporte técnico, cotiza un proyecto de sistemas o consulta disponibilidad de equipos.
          </p>
          <dl className="mt-8 space-y-4 text-sm">
            <div>
              <dt className="font-semibold text-slate-900">Línea Directa / WhatsApp</dt>
              <dd className="text-slate-600">+57 301 785 3152</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">Correo Electrónico</dt>
              <dd className="text-slate-600">clsolutions05@gmail.com</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">Cobertura</dt>
              <dd className="text-slate-600">Atención Presencial & Remota</dd>
            </div>
          </dl>
        </div>

        <ContactForm />
      </div>
    </section>
  );
}