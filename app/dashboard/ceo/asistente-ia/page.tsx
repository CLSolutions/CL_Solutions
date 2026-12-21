import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function CeoAsistenteIaPage() {
  return (
    <RoleModuleView
      requiredRole="CEO"
      title="Asistente IA Ejecutivo"
      description="Soporte conversacional para consultas estratégicas, navegación del portal y lineamientos corporativos."
      backHref="/dashboard/ceo"
      showAssistantHint
      capabilities={[
        'Consultas rápidas sobre métricas y estructura de roles',
        'Orientación sobre políticas de seguridad y acceso 2FA',
        'Acceso permanente desde el botón flotante inferior derecho',
        'Asistencia guiada para navegación en el panel',
      ]}
    />
  );
}