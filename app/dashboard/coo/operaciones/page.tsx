import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function CooOperacionesPage() {
  return (
    <RoleModuleView
      requiredRole="COO"
      title="Operaciones"
      description="Seguimiento de procesos internos, flujos de trabajo y continuidad operativa de CL Solutions."
      backHref="/dashboard/coo"
      capabilities={[
        'Monitoreo de procesos operativos clave',
        'Seguimiento de cumplimiento de SLA internos',
        'Coordinación entre áreas de soporte y desarrollo',
        'Control de incidencias operativas',
      ]}
    />
  );
}