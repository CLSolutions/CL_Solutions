export default function AdminHelpPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
          Centro de Ayuda
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Guía rápida de operación y seguridad para el rol Administrador de Sistemas.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-brand-navy">Gestión de Usuarios y Roles</h2>
          <p className="mt-2 text-sm text-brand-muted">
            Desde la sección de Usuarios puedes crear cuentas internas, editar documentos
            de identidad y reasignar roles. Los roles con autenticación de dos factores
            (2FA) obligatoria generan una clave TOTP única al asignarse.
          </p>
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-brand-navy">Gestión de Inventario</h2>
          <p className="mt-2 text-sm text-brand-muted">
            Registra productos con SKU único, precio unitario y alerta de stock mínimo.
            Cuando las existencias llegan a cero, el estado se actualiza automáticamente a
            Agotado si el producto estaba Activo.
          </p>
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-brand-navy">Copias de Seguridad Cifradas</h2>
          <p className="mt-2 text-sm text-brand-muted">
            Los respaldos se exportan con cifrado autenticado AES-256-GCM en formato
            .clbak.json. Cualquier alteración externa del archivo invalida su firma y
            bloquea la restauración por seguridad.
          </p>
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-brand-navy">Asistente de IA</h2>
          <p className="mt-2 text-sm text-brand-muted">
            El asistente utiliza Google Gemini con indicadores reales del sistema para
            ayudarte a redactar informes, analizar alertas de inventario y revisar la
            cobertura de seguridad 2FA.
          </p>
        </section>
      </div>
    </div>
  );
}