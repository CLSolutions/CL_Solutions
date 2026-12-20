import { RoleOverview } from '@/components/dashboard/RoleOverview';

export default function RrhhDashboardPage() {
  return (
    <RoleOverview
      requiredRole="RRHH"
      title="Panel de Recursos Humanos"
      description="Accede al directorio de personal, reportes de gestión humana y políticas internas."
    />
  );
}