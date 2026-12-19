import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
        <div>
          <p className="text-lg font-bold text-white">CL SOLUTIONS</p>
          <p className="mt-3 text-sm text-slate-400">
            Sistemas, innovación, infraestructura y soporte técnico integral para empresas.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Compañía</h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/nosotros" className="hover:text-white">Nosotros</Link></li>
            <li><Link href="/servicios" className="hover:text-white">Servicios</Link></li>
            <li><Link href="/portafolio" className="hover:text-white">Portafolio</Link></li>
            <li><Link href="/productos" className="hover:text-white">Productos</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Acceso Corporativo</h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/login" className="hover:text-white">Intranet Funcionarios</Link></li>
            <li><Link href="/login" className="hover:text-white">Portal de Clientes</Link></li>
            <li><Link href="/contacto" className="hover:text-white">Soporte y Cotizaciones</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Atención</h3>
          <ul className="mt-4 space-y-2 text-sm text-slate-400">
            <li>Lun - Vie: 8:00 AM - 6:00 PM</li>
            <li>Sábados: 8:00 AM - 1:00 PM</li>
            <li>Emergencias: 24/7</li>
            <li className="text-slate-200">+57 301 785 3152</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        © 2026 CL SOLUTIONS. Todos los derechos reservados.
      </div>
    </footer>
  );
}