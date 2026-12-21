import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function MarketingCampanasPage() {
  return (
    <RoleModuleView
      requiredRole="MARKETING"
      title="Campañas y Comunicaciones"
      description="Planificación, ejecución y seguimiento de campañas de posicionamiento y comunicación corporativa."
      backHref="/dashboard/marketing"
      capabilities={[
        'Organización de campañas activas y programadas',
        'Gestión de mensajes y lineamientos de marca',
        'Coordinación de lanzamientos con el equipo comercial',
        'Control de piezas y canales de difusión',
      ]}
    />
  );
}