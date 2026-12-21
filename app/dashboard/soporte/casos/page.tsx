import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function SoporteCasosPage() {
  return (
    <RoleModuleView
      requiredRole="SOPORTE_TECNICO"
      title="Casos de Soporte"
      description="Atención, clasificación y seguimiento de solicitudes técnicas de usuarios y clientes corporativos."
      backHref="/dashboard/soporte"
      capabilities={[
        'Recepción y priorización de incidentes',
        'Seguimiento de tiempos de respuesta (SLA)',
        'Escalamiento de casos al equipo de desarrollo',
        'Registro de soluciones y base de conocimiento',
      ]}
    />
  );
}