import { RoleOverview } from '@/components/dashboard/RoleOverview';

export default function CooDashboardPage() {
  return (
    <RoleOverview
      requiredRole="COO"
      title="Panel de Dirección de Operaciones"
      description="Supervisa el estado operativo, accede a reportes de cumplimiento y gestiona tu perfil corporativo."
    />
  );
}