import { RoleOverview } from '@/components/dashboard/RoleOverview';

export default function DesarrolladorDashboardPage() {
  return (
    <RoleOverview
      requiredRole="DESARROLLADOR"
      title="Panel de Ingeniería de Desarrollo"
      description="Accede a proyectos asignados, documentación técnica interna y gestión de tu perfil."
    />
  );
}