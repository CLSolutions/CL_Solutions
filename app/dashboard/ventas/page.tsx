import { RoleOverview } from '@/components/dashboard/RoleOverview';

export default function VentasDashboardPage() {
  return (
    <RoleOverview
      requiredRole="VENTAS"
      title="Panel Comercial y Ventas"
      description="Consulta clientes, prospectos y reportes de desempeño comercial."
    />
  );
}