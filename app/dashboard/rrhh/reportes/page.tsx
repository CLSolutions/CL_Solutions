import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function RrhhReportesPage() {
  return (
    <RoleModuleView
      requiredRole="RRHH"
      title="Reportes de Gestión Humana"
      description="Informes consolidados de plantilla, distribución organizacional y cumplimiento interno."
      backHref="/dashboard/rrhh"
      capabilities={[
        'Distribución de colaboradores por área y rol',
        'Seguimiento de altas y bajas del periodo',
        'Indicadores de cumplimiento de políticas internas',
        'Resumen ejecutivo para dirección general',
      ]}
    />
  );
}