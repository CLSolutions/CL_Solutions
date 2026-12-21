import Link from 'next/link';
import { ROLE_LABELS, type RoleCode } from '@/lib/dashboard/navigation';

export function RoleHelpView({ requiredRole }: { requiredRole: RoleCode }) {
  const isAdmin = requiredRole === 'ADMIN';
  const isClient = requiredRole === 'CLIENTE';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
          Centro de Ayuda — {ROLE_LABELS[requiredRole]}
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Guía rápida de navegación, seguridad y soporte para tu rol en CL Solutions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-brand-navy">Acceso y Seguridad</h2>
          <p className="mt-2 text-sm text-brand-muted">
            Tu sesión está protegida mediante cookies cifradas. Al finalizar tu jornada,
            utiliza el botón de cierre de sesión ubicado en la parte superior derecha.
          </p>
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-brand-navy">Actualización de Datos</h2>
          <p className="mt-2 text-sm text-brand-muted">
            Desde <strong>Mi Perfil</strong> puedes editar tu nombre, apellido y foto.
            {isAdmin
              ? ' Como administrador, también puedes actualizar documentos de identidad.'
              : ' Por seguridad, la modificación del número de documento requiere solicitud al administrador.'}
          </p>
        </section>

        {isClient ? (
          <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:col-span-2">
            <h2 className="text-base font-bold text-brand-navy">
              Servicios y Cotizaciones
            </h2>
            <p className="mt-2 text-sm text-brand-muted">
              Consulta nuestro catálogo o radica una nueva solicitud comercial directamente
              desde el sitio principal.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/servicios"
                className="rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-blue"
              >
                Ver servicios
              </Link>
              <Link
                href="/contacto"
                className="rounded-lg border border-brand-border px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
              >
                Solicitar cotización
              </Link>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm md:col-span-2">
            <h2 className="text-base font-bold text-brand-navy">Soporte Interno</h2>
            <p className="mt-2 text-sm text-brand-muted">
              Si presentas inconvenientes con permisos, códigos 2FA o visualización de
              reportes, contacta al Administrador de Sistemas.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}