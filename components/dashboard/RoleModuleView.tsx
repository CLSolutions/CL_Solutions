import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  FileText,
} from 'lucide-react';
import { ROLE_LABELS, type RoleCode } from '@/lib/dashboard/navigation';

interface RoleModuleViewProps {
  requiredRole: RoleCode;
  title: string;
  description: string;
  backHref: string;
  backLabel?: string;
  capabilities: string[];
  showAssistantHint?: boolean;
}

export function RoleModuleView({
  requiredRole,
  title,
  description,
  backHref,
  backLabel = 'Volver al resumen',
  capabilities,
  showAssistantHint = false,
}: RoleModuleViewProps) {
  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-surface px-3 py-1 text-xs font-semibold text-brand-navy">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                {ROLE_LABELS[requiredRole]}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-brand-blue">
                <Clock className="h-3 w-3" aria-hidden="true" />
                Módulo habilitado
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-brand-navy">
              {title}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-brand-muted">
              {description}
            </p>
          </div>

          <Link
            href={backHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-brand-border bg-white px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-surface"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {backLabel}
          </Link>
        </div>
      </header>

      {showAssistantHint && (
        <section className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-5 text-sm text-brand-navy">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand-blue" aria-hidden="true" />
          <div>
            <p className="font-semibold">Asistente Virtual Disponible</p>
            <p className="mt-0.5 text-brand-muted">
              Puedes abrir el chat del asistente en cualquier momento usando el botón flotante en la esquina inferior derecha de la pantalla.
            </p>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 border-b border-brand-border pb-4">
          <FileText className="h-5 w-5 text-brand-blue" aria-hidden="true" />
          <h2 className="text-base font-bold text-brand-navy">
            Alcance y operaciones del módulo
          </h2>
        </div>

        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {capabilities.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-xl border border-brand-border bg-brand-surface/40 p-3.5 text-sm text-brand-navy"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}