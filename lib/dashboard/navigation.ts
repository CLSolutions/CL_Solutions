export type RoleCode =
  | 'ADMIN'
  | 'CEO'
  | 'COO'
  | 'CTO'
  | 'DESARROLLADOR'
  | 'SOPORTE_TECNICO'
  | 'VENTAS'
  | 'RRHH'
  | 'MARKETING'
  | 'CLIENTE';

export interface DashboardNavItem {
  href: string;
  label: string;
  description: string;
  icon:
    | 'resumen'
    | 'usuarios'
    | 'inventario'
    | 'administracion'
    | 'reportes'
    | 'backup'
    | 'ia'
    | 'ayuda'
    | 'perfil'
    | 'operaciones'
    | 'tecnologia'
    | 'codigo'
    | 'soporte'
    | 'ventas'
    | 'rrhh'
    | 'marketing';
}

export const ROLE_LABELS: Record<RoleCode, string> = {
  ADMIN: 'Administrador de Sistemas',
  CEO: 'Director Ejecutivo',
  COO: 'Director de Operaciones',
  CTO: 'Director de Tecnología',
  DESARROLLADOR: 'Ingeniero de Desarrollo',
  SOPORTE_TECNICO: 'Soporte Técnico',
  VENTAS: 'Ejecutivo de Ventas',
  RRHH: 'Recursos Humanos',
  MARKETING: 'Marketing y Comunicaciones',
  CLIENTE: 'Cliente Corporativo',
};

export const ROLE_NAVIGATION: Record<RoleCode, DashboardNavItem[]> = {
  ADMIN: [
    { href: '/dashboard/admin', label: 'Resumen', description: 'Indicadores generales del sistema', icon: 'resumen' },
    { href: '/dashboard/admin/usuarios', label: 'Gestión de Usuarios', description: 'Cuentas, roles y acceso 2FA', icon: 'usuarios' },
    { href: '/dashboard/admin/inventario', label: 'Gestión de Inventario', description: 'Activos y existencias', icon: 'inventario' },
    { href: '/dashboard/admin/administracion', label: 'Gestión Administrativa', description: 'Configuración y reportes', icon: 'administracion' },
    { href: '/dashboard/admin/backups', label: 'Copias de Seguridad', description: 'Generar y restaurar respaldos', icon: 'backup' },
    { href: '/dashboard/admin/asistente-ia', label: 'Asistente IA', description: 'Análisis inteligente del sistema', icon: 'ia' },
    { href: '/dashboard/admin/ayuda', label: 'Ayuda', description: 'Guías y soporte del sistema', icon: 'ayuda' },
    { href: '/dashboard/admin/perfil', label: 'Mi Perfil', description: 'Datos personales y foto', icon: 'perfil' },
  ],
  CEO: [
    { href: '/dashboard/ceo', label: 'Resumen Ejecutivo', description: 'Métricas clave de dirección', icon: 'resumen' },
    { href: '/dashboard/ceo/reportes', label: 'Reportes', description: 'Informes consolidados', icon: 'reportes' },
    { href: '/dashboard/ceo/directorio', label: 'Directorio', description: 'Personal y clientes', icon: 'usuarios' },
    { href: '/dashboard/ceo/asistente-ia', label: 'Asistente IA', description: 'Consultas estratégicas', icon: 'ia' },
    { href: '/dashboard/ceo/ayuda', label: 'Ayuda', description: 'Manual ejecutivo', icon: 'ayuda' },
    { href: '/dashboard/ceo/perfil', label: 'Mi Perfil', description: 'Datos personales y foto', icon: 'perfil' },
  ],
  COO: [
    { href: '/dashboard/coo', label: 'Resumen Operativo', description: 'Estado de operaciones', icon: 'resumen' },
    { href: '/dashboard/coo/operaciones', label: 'Operaciones', description: 'Procesos y seguimiento', icon: 'operaciones' },
    { href: '/dashboard/coo/reportes', label: 'Reportes', description: 'Eficiencia y cumplimiento', icon: 'reportes' },
    { href: '/dashboard/coo/ayuda', label: 'Ayuda', description: 'Guía operativa', icon: 'ayuda' },
    { href: '/dashboard/coo/perfil', label: 'Mi Perfil', description: 'Datos personales', icon: 'perfil' },
  ],
  CTO: [
    { href: '/dashboard/cto', label: 'Resumen Tecnológico', description: 'Infraestructura y seguridad', icon: 'resumen' },
    { href: '/dashboard/cto/arquitectura', label: 'Tecnología', description: 'Sistemas y políticas', icon: 'tecnologia' },
    { href: '/dashboard/cto/reportes', label: 'Reportes', description: 'Métricas técnicas', icon: 'reportes' },
    { href: '/dashboard/cto/ayuda', label: 'Ayuda', description: 'Documentación técnica', icon: 'ayuda' },
    { href: '/dashboard/cto/perfil', label: 'Mi Perfil', description: 'Datos personales', icon: 'perfil' },
  ],
  DESARROLLADOR: [
    { href: '/dashboard/desarrollador', label: 'Resumen', description: 'Panel de desarrollo', icon: 'resumen' },
    { href: '/dashboard/desarrollador/proyectos', label: 'Proyectos', description: 'Entregas y repositorios', icon: 'codigo' },
    { href: '/dashboard/desarrollador/ayuda', label: 'Ayuda', description: 'Documentación interna', icon: 'ayuda' },
    { href: '/dashboard/desarrollador/perfil', label: 'Mi Perfil', description: 'Datos personales', icon: 'perfil' },
  ],
  SOPORTE_TECNICO: [
    { href: '/dashboard/soporte', label: 'Resumen', description: 'Panel de soporte', icon: 'resumen' },
    { href: '/dashboard/soporte/casos', label: 'Casos de Soporte', description: 'Atención de solicitudes', icon: 'soporte' },
    { href: '/dashboard/soporte/ayuda', label: 'Ayuda', description: 'Base de conocimiento', icon: 'ayuda' },
    { href: '/dashboard/soporte/perfil', label: 'Mi Perfil', description: 'Datos personales', icon: 'perfil' },
  ],
  VENTAS: [
    { href: '/dashboard/ventas', label: 'Resumen', description: 'Panel comercial', icon: 'resumen' },
    { href: '/dashboard/ventas/clientes', label: 'Clientes y Prospectos', description: 'Gestión comercial', icon: 'ventas' },
    { href: '/dashboard/ventas/reportes', label: 'Reportes', description: 'Resultados comerciales', icon: 'reportes' },
    { href: '/dashboard/ventas/ayuda', label: 'Ayuda', description: 'Guía de ventas', icon: 'ayuda' },
    { href: '/dashboard/ventas/perfil', label: 'Mi Perfil', description: 'Datos personales', icon: 'perfil' },
  ],
  RRHH: [
    { href: '/dashboard/rrhh', label: 'Resumen', description: 'Panel de talento humano', icon: 'resumen' },
    { href: '/dashboard/rrhh/personal', label: 'Personal', description: 'Directorio de empleados', icon: 'rrhh' },
    { href: '/dashboard/rrhh/reportes', label: 'Reportes', description: 'Informes de gestión humana', icon: 'reportes' },
    { href: '/dashboard/rrhh/ayuda', label: 'Ayuda', description: 'Políticas y guías', icon: 'ayuda' },
    { href: '/dashboard/rrhh/perfil', label: 'Mi Perfil', description: 'Datos personales', icon: 'perfil' },
  ],
  MARKETING: [
    { href: '/dashboard/marketing', label: 'Resumen', description: 'Panel de comunicaciones', icon: 'resumen' },
    { href: '/dashboard/marketing/campanas', label: 'Campañas', description: 'Gestión de campañas', icon: 'marketing' },
    { href: '/dashboard/marketing/reportes', label: 'Reportes', description: 'Análisis de alcance', icon: 'reportes' },
    { href: '/dashboard/marketing/ayuda', label: 'Ayuda', description: 'Lineamientos de marca', icon: 'ayuda' },
    { href: '/dashboard/marketing/perfil', label: 'Mi Perfil', description: 'Datos personales', icon: 'perfil' },
  ],
  CLIENTE: [
    { href: '/dashboard/cliente', label: 'Resumen', description: 'Estado de su cuenta', icon: 'resumen' },
    { href: '/dashboard/cliente/perfil', label: 'Mi Perfil', description: 'Datos de contacto', icon: 'perfil' },
    { href: '/dashboard/cliente/ayuda', label: 'Ayuda', description: 'Centro de soporte', icon: 'ayuda' },
  ],
};