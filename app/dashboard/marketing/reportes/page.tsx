import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function MarketingReportesPage() {
  return (
    <RoleModuleView
      requiredRole="MARKETING"
      title="Reportes de Alcance"
      description="Métricas de impacto, interacción y rendimiento de las campañas de marketing."
      backHref="/dashboard/marketing"
      capabilities={[
        'Resumen de alcance por canal y campaña',
        'Seguimiento de generación de prospectos',
        'Comparativos de desempeño entre periodos',
        'Indicadores para optimización de estrategia',
      ]}
    />
  );
}