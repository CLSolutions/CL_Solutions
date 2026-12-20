import { RoleOverview } from '@/components/dashboard/RoleOverview';

export default function MarketingDashboardPage() {
  return (
    <RoleOverview
      requiredRole="MARKETING"
      title="Panel de Marketing y Comunicaciones"
      description="Administra campañas, revisa reportes de alcance y consulta lineamientos de marca."
    />
  );
}