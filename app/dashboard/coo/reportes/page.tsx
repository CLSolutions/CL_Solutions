import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function CooReportesPage() {
  return (
    <RoleModuleView
      requiredRole="COO"
      title="Reportes Operativos"
      description="Informes de eficiencia, cumplimiento y desempeño de las áreas operativas."
      backHref="/dashboard/coo"
      capabilities={[
        'Indicadores de eficiencia por proceso',
        'Comparativos de cumplimiento mensual',
        'Estado de entregas y compromisos internos',
        'Consolidado para revisión de dirección',
      ]}
    />
  );
}