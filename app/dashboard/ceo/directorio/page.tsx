import { RoleModuleView } from '@/components/dashboard/RoleModuleView';

export default function CeoDirectorioPage() {
  return (
    <RoleModuleView
      requiredRole="CEO"
      title="Directorio Corporativo"
      description="Vista ejecutiva de personal interno y clientes registrados en CL Solutions (solo lectura)."
      backHref="/dashboard/ceo"
      capabilities={[
        'Consulta del equipo interno por rol',
        'Listado de clientes corporativos activos',
        'Estado de cuentas y cobertura 2FA',
        'Trazabilidad de fechas de alta en la plataforma',
      ]}
    />
  );
}