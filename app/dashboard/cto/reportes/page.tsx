import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function CtoReportesPage() {
  return (
    <RoleModuleView
      requiredRole="CTO"
      title="Reportes Técnicos"
      description="Métricas de estabilidad, seguridad de accesos y desempeño de los servicios tecnológicos."
      backHref="/dashboard/cto"
      capabilities={[
        'Cobertura de autenticación 2FA en cuentas internas',
        'Estado de respaldos y copias de seguridad',
        'Resumen de eventos de autenticación y auditoría',
        'Indicadores de salud de integraciones externas',
      ]}
    />
  );
}