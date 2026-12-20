import { RoleOverview } from '@/components/dashboard/RoleOverview';

export default function CtoDashboardPage() {
  return (
    <RoleOverview
      requiredRole="CTO"
      title="Panel de Dirección de Tecnología"
      description="Monitorea la arquitectura, políticas de seguridad y reportes técnicos de la plataforma."
    />
  );
}