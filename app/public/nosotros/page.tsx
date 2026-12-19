export default function NosotrosPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Sobre CL SOLUTIONS</h1>
      <p className="mt-4 max-w-3xl text-lg text-slate-600">
        Somos una firma de ingeniería informática y soporte tecnológico enfocada en garantizar la continuidad operativa de empresas mediante infraestructura robusta, desarrollo a la medida y atención especializada.
      </p>

      <div className="mt-12 grid gap-8 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900">Misión</h2>
          <p className="mt-2 text-sm text-slate-600">
            Proveer soluciones tecnológicas confiables y escalables que eliminen interrupciones y potencien la productividad empresarial.
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900">Visión</h2>
          <p className="mt-2 text-sm text-slate-600">
            Consolidarnos como el socio tecnológico de referencia en infraestructura, desarrollo de sistemas y ciberseguridad corporativa.
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900">Compromiso</h2>
          <p className="mt-2 text-sm text-slate-600">
            Atención rigurosa con tiempos de respuesta controlados, trazabilidad y seguridad de datos en cada intervención.
          </p>
        </div>
      </div>
    </section>
  );
}