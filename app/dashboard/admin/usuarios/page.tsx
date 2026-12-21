import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function AdminUsuariosPage() {
  return (
    <RoleModuleView
      requiredRole="ADMIN"
      title="Gestión de Usuarios"
      description="Administración centralizada de cuentas corporativas, asignación de roles RBAC y control de autenticación 2FA."
      backHref="/dashboard/admin"
      capabilities={[
        'Listado y filtrado de cuentas internas y clientes',
        'Asignación y revocación de roles (RBAC)',
        'Activación, desactivación y desbloqueo de cuentas',
        'Gestión y restablecimiento de autenticación 2FA',
      ]}
    />
  );
}