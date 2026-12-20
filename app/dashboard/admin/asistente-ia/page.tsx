import { AiAssistantChat } from '@/components/ai/AiAssistantChat';
import { ROLE_LABELS } from '@/lib/dashboard/navigation';

export default function AdminAiAssistantPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
          Asistente Inteligente
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Solicita informes operativos, análisis de indicadores de usuarios o inventario y
          guías de seguridad.
        </p>
      </div>

      <AiAssistantChat roleLabel={ROLE_LABELS.ADMIN} />
    </div>
  );
}