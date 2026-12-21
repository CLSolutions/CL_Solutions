import Link from 'next/link';
import {
  ShieldCheck,
  UserCog,
  KeyRound,
  HelpCircle,
  ArrowRight,
  Headphones,
  FileText,
} from 'lucide-react';
import { ROLE_LABELS, type RoleCode } from '@/lib/dashboard/navigation';

interface FaqItem {
  question: string;
  answer: string;
}

const COMMON_FAQS: FaqItem[] = [
  {
    question: '¿Cómo actualizo mi nombre o correo electrónico?',
    answer:
      'Ingresa a la sección "Mi Perfil" desde el menú lateral. Modifica los campos habilitados y pulsa "Guardar cambios".',
  },
  {
    question: '¿Por qué no puedo cambiar mi número de documento?',
    answer:
      'Por seguridad y trazabilidad en el sistema, solo un Administrador de Sistemas puede modificar el tipo y número de documento.',
  },
  {
    question: '¿Qué hago si olvidé mi contraseña o mi cuenta fue bloqueada?',
    answer:
      'Tras 5 intentos fallidos la cuenta se bloquea temporalmente por 15 minutos. Puedes usar la opción "¿Olvidaste tu contraseña?" en la pantalla de inicio de sesión para restablecerla y desbloquear tu acceso.',
  },
];

export function RoleHelpView({ requiredRole }: { requiredRole: RoleCode }) {
  const isAdmin = requiredRole === 'ADMIN';
  const isClient = requiredRole === 'CLIENTE';

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-surface px-3 py-1 text-xs font-semibold text-brand-navy">
              <HelpCircle className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
              Centro de Ayuda
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-brand-navy">
              Soporte y Guías — {ROLE_LABELS[requiredRole]}
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              Documentación operativa, políticas de seguridad y canales de atención para tu cuenta en CL Solutions.
            </p>
          </div>
          {isClient && (
            <Link
              href="/contacto"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue"
            >
              <Headphones className="h-4 w-4" aria-hidden="true" />
              Contactar soporte
            </Link>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-brand-navy">Seguridad de Sesión</h2>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted">
            Tu acceso está protegido con cookies HttpOnly cifradas. Al terminar tu jornada, usa el botón de cierre de sesión en la cabecera superior derecha.
          </p>
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <UserCog className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-brand-navy">Gestión de Perfil</h2>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted">
            {isAdmin
              ? 'Como administrador, puedes editar tu información personal y los documentos de identidad registrados.'
              : 'Puedes mantener actualizado tu nombre, apellido y correo electrónico desde la sección Mi Perfil.'}
          </p>
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-brand-navy">Política de Contraseñas</h2>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted">
            Usa contraseñas de mínimo 8 caracteres con mayúsculas, minúsculas, números y símbolos. Nunca compartas tus credenciales ni enlaces de recuperación.
          </p>
        </section>
      </div>

      {/* Preguntas frecuentes */}
      <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 border-b border-brand-border pb-4">
          <FileText className="h-5 w-5 text-brand-blue" aria-hidden="true" />
          <h2 className="text-lg font-bold text-brand-navy">Preguntas frecuentes</h2>
        </div>

        <div className="mt-2 divide-y divide-brand-border">
          {COMMON_FAQS.map((faq) => (
            <details key={faq.question} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-brand-navy hover:text-brand-blue">
                <span>{faq.question}</span>
                <span className="text-lg font-normal text-brand-muted transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-brand-muted">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {isClient ? (
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-base font-bold text-brand-navy">Accesos rápidos comerciales</h2>
          <p className="mt-1 text-sm text-brand-muted">
            Explora nuestro portafolio o radica una nueva solicitud directamente en el portal público.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/servicios"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-blue"
            >
              Ver servicios
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/contacto"
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
            >
              Solicitar cotización
            </Link>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-brand-border bg-brand-navy p-6 text-white shadow-sm sm:p-8">
          <h2 className="text-base font-bold">Soporte Técnico Interno</h2>
          <p className="mt-1 text-sm text-white/80">
            Si presentas inconvenientes con permisos RBAC, códigos 2FA o visualización de reportes, escala el caso directamente al Administrador de Sistemas.
          </p>
        </section>
      )}
    </div>
  );
}