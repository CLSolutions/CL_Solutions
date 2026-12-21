import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function VentasReportesPage() {
  return (
    <RoleModuleView
      requiredRole="VENTAS"
      title="Reportes Comerciales"
      description="Análisis de resultados de ventas, conversión de prospectos y cumplimiento de metas."
      backHref="/dashboard/ventas"
      capabilities={[
        'Resumen de oportunidades por etapa comercial',
        'Tasas de conversión de solicitudes a clientes',
        'Seguimiento de metas mensuales y trimestrales',
        'Consolidado de actividad comercial',
      ]}
    />
  );
}