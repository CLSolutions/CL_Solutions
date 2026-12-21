import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function VentasClientesPage() {
  return (
    <RoleModuleView
      requiredRole="VENTAS"
      title="Clientes y Prospectos"
      description="Gestión del pipeline comercial, seguimiento de oportunidades y atención de cuentas corporativas."
      backHref="/dashboard/ventas"
      capabilities={[
        'Seguimiento de prospectos y leads calificados',
        'Historial de cotizaciones y propuestas comerciales',
        'Estado de cuentas corporativas activas',
        'Coordinación de onboarding de nuevos clientes',
      ]}
    />
  );
}