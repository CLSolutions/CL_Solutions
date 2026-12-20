import { RoleOverview } from '@/components/dashboard/RoleOverview';

export default function SoporteDashboardPage() {
  return (
    <RoleOverview
      requiredRole="SOPORTE_TECNICO"
      title="Panel de Soporte Técnico"
      description="Gestiona casos de soporte, consulta la base de conocimiento y actualiza tus datos."
    />
  );
}