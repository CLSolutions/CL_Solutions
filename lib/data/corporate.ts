export interface ServiceItem {
  id: string;
  category: 'INFRAESTRUCTURA' | 'DESARROLLO' | 'CIBERSEGURIDAD' | 'OFIMATICA';
  title: string;
  summary: string;
  features: string[];
}

export interface PortfolioItem {
  id: string;
  category: 'SISTEMAS' | 'SOPORTE_REDES';
  title: string;
  clientSector: string;
  impact: string;
  stack: string[];
}

export interface ProductCategory {
  id: string;
  title: string;
  description: string;
  items: string[];
}

export const CORPORATE_METRICS = [
  { label: 'Equipos y Servidores Atendidos', value: '500+' },
  { label: 'Disponibilidad Garantizada', value: '99.9%' },
  { label: 'Tiempo Medio de Respuesta', value: '< 15m' },
  { label: 'Compromiso y Seguridad de Datos', value: '100%' },
] as const;

export const SERVICES: ServiceItem[] = [
  {
    id: 'soporte-tecnico',
    category: 'INFRAESTRUCTURA',
    title: 'Soporte Técnico Especializado',
    summary: 'Mantenimiento preventivo y correctivo para hardware, ordenadores, servidores y periféricos corporativos.',
    features: ['Mesa de ayuda presencial y remota', 'Diagnóstico avanzado de hardware', 'Planes de mantenimiento periódico'],
  },
  {
    id: 'sistemas-medida',
    category: 'DESARROLLO',
    title: 'Sistemas & Software a Medida',
    summary: 'Desarrollo de plataformas empresariales, portales web, bases de datos y automatización de procesos.',
    features: ['ERP y CRM para gestión interna', 'Portales web corporativos SSR', 'APIs e integración de sistemas'],
  },
  {
    id: 'administracion-servidores',
    category: 'INFRAESTRUCTURA',
    title: 'Administración de Servidores',
    summary: 'Gestión de entornos Windows Server y Linux, Active Directory, archivos compartidos y licencias.',
    features: ['Configuración de dominio y usuarios', 'Virtualización (VMware / Hyper-V)', 'Optimización de rendimiento'],
  },
  {
    id: 'redes-cableado',
    category: 'INFRAESTRUCTURA',
    title: 'Instalación de Redes y Cableado',
    summary: 'Redes locales para oficinas con cableado estructurado y configuración Wi-Fi empresarial.',
    features: ['Instalación de cableado de red', 'Conexión de equipos y puntos de red', 'Configuración de red Wi-Fi'],
  },
  {
    id: 'seguridad-antivirus',
    category: 'CIBERSEGURIDAD',
    title: 'Instalación de Antivirus y Seguridad',
    summary: 'Implementación y configuración de soluciones antivirus para equipos de hogar y oficina.',
    features: ['Instalación y configuración inicial', 'Actualización continua de firmas', 'Revisión básica de seguridad'],
  },
  {
    id: 'diseno-interfaces',
    category: 'DESARROLLO',
    title: 'Diseño Gráfico, Interfaces y Multimedia',
    summary: 'Recursos gráficos y diseño de interfaces claras para sitios web y aplicaciones corporativas.',
    features: ['Diseño UI para web y apps', 'Piezas gráficas digitales', 'Contenido multimedia corporativo'],
  },
  {
    id: 'consultoria-it',
    category: 'INFRAESTRUCTURA',
    title: 'Consultoría en Innovación IT',
    summary: 'Asesoramiento estratégico para adquisición de equipos, licencias y migración tecnológica rentable.',
    features: ['Asesoría de compras de hardware', 'Planes de reducción de costes IT', 'Planes de Recuperación ante Desastres (DRP)'],
  },
  {
    id: 'venta-ofimatica',
    category: 'OFIMATICA',
    title: 'Venta de Productos Ofimáticos',
    summary: 'Accesorios, periféricos, suministros, licencias y equipos ofimáticos para tu oficina.',
    features: ['Accesorios y periféricos', 'Suministros e insumos', 'Equipos y licencias oficiales'],
  },
];

export const PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 'case-erp-gestion',
    category: 'SISTEMAS',
    title: 'Sistema Interno de Gestión Empresarial',
    clientSector: 'Sector Corporativo',
    impact: 'Transición operativa rápida, control centralizado y capacitación integral al personal.',
    stack: ['Next.js', 'PostgreSQL', 'RBAC'],
  },
  {
    id: 'case-cableado-wifi',
    category: 'SOPORTE_REDES',
    title: 'Cableado Estructurado y Wi-Fi Corporativo',
    clientSector: 'Oficinas Administrativas',
    impact: 'Cero caídas de red y mejora medible en rendimiento y estabilidad de conectividad.',
    stack: ['Cableado Cat6', 'Wi-Fi Empresarial', 'Firewall'],
  },
  {
    id: 'case-servidor-critico',
    category: 'SOPORTE_REDES',
    title: 'Recuperación Crítica de Servidor Principal',
    clientSector: 'Operaciones y Logística',
    impact: 'Resolución en tiempo récord y migración a plan de mantenimiento preventivo.',
    stack: ['Windows Server', 'Active Directory', 'Backups'],
  },
];

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    id: 'accesorios',
    title: 'Accesorios y Periféricos',
    description: 'Complementos de conectividad y productividad para tus puestos de trabajo.',
    items: ['Teclados y mouse corporativos', 'Monitores y bases ergonómicas', 'Adaptadores, docks y cables'],
  },
  {
    id: 'suministros',
    title: 'Suministros de Oficina',
    description: 'Insumos originales y compatibles para mantener tu operación sin pausas.',
    items: ['Tóner y tintas', 'Papelería y etiquetas técnicas', 'Kits de mantenimiento'],
  },
  {
    id: 'licencias',
    title: 'Licencias de Software',
    description: 'Licenciamiento original y gestión de renovaciones para empresas.',
    items: ['Suites ofimáticas', 'Sistemas operativos Windows/Server', 'Antivirus corporativos'],
  },
  {
    id: 'equipos',
    title: 'Equipos Ofimáticos',
    description: 'Hardware seleccionado según carga de trabajo y presupuesto empresarial.',
    items: ['Portátiles y desktops corporativos', 'Impresoras multifuncionales', 'Servidores y UPS'],
  },
];