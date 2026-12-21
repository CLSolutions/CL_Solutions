import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function CeoReportesPage() {
  return (
    <RoleModuleView
      requiredRole="CEO"
      title="Reportes Ejecutivos"
      description="Consolidado de indicadores estratégicos, crecimiento de cuentas y postura de seguridad organizacional."
      backHref="/dashboard/ceo"
      capabilities={[
        'Resumen consolidado de usuarios y roles',
        'Indicadores de adopción de autenticación 2FA',
        'Seguimiento de actividad corporativa',
        'Exportación ejecutiva de informes periódicos',
      ]}
    />
  );
}