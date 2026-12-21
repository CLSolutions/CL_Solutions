import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function DesarrolladorProyectosPage() {
  return (
    <RoleModuleView
      requiredRole="DESARROLLADOR"
      title="Proyectos y Repositorios"
      description="Gestión de entregas técnicas, ramas de desarrollo y documentación de los servicios de CL Solutions."
      backHref="/dashboard/desarrollador"
      capabilities={[
        'Seguimiento de entregas y sprints activos',
        'Acceso a lineamientos de código y PRs',
        'Control de despliegues y entornos de prueba',
        'Documentación de APIs y esquemas de datos',
      ]}
    />
  );
}