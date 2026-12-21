import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function CtoArquitecturaPage() {
  return (
    <RoleModuleView
      requiredRole="CTO"
      title="Tecnología y Arquitectura"
      description="Supervisión de infraestructura, arquitectura de software, integraciones y políticas técnicas."
      backHref="/dashboard/cto"
      capabilities={[
        'Estándares de arquitectura Next.js y Neon Postgres',
        'Políticas de cifrado (scrypt, AES-256-GCM y TLS)',
        'Control de acceso basado en roles (RBAC)',
        'Revisión de disponibilidad y rendimiento del portal',
      ]}
    />
  );
}