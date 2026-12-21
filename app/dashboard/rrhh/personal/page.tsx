import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function RrhhPersonalPage() {
  return (
    <RoleModuleView
      requiredRole="RRHH"
      title="Gestión de Personal"
      description="Directorio de colaboradores internos, estructura de roles y seguimiento de talento humano."
      backHref="/dashboard/rrhh"
      capabilities={[
        'Consulta de colaboradores por departamento y rol',
        'Seguimiento de ingresos y vinculación interna',
        'Actualización de información de contacto',
        'Control de estados de cuenta de personal',
      ]}
    />
  );
}