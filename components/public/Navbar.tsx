'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/nosotros', label: 'Nosotros' },
  { href: '/servicios', label: 'Servicios' },
  { href: '/portafolio', label: 'Portafolio' },
  { href: '/productos', label: 'Productos' },
  { href: '/contacto', label: 'Contacto' },
] as const;

interface NavbarProps {
  sessionSlot?: ReactNode;
}

export function Navbar({ sessionSlot }: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const fallbackLoginButton = (
    <Link
      href="/login"
      className="rounded-md border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
    >
      Acceso Portal
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-xl font-bold tracking-tight text-slate-900">
          CL <span className="text-blue-700">SOLUTIONS</span>
        </Link>

        <nav aria-label="Navegación principal" className="hidden gap-6 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                className={`text-sm font-medium transition-colors ${
                  isActive ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {sessionSlot ?? fallbackLoginButton}
          <Link
            href="/contacto"
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Cotizar
          </Link>
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-md p-2 text-slate-700 hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col space-y-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`text-sm font-medium ${
                  pathname === link.href ? 'text-blue-700' : 'text-slate-700'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
              <div onClick={() => setMobileOpen(false)}>
                {sessionSlot ?? (
                  <Link
                    href="/login"
                    className="block rounded-md border border-slate-300 px-4 py-2 text-center text-sm font-medium text-slate-800"
                  >
                    Acceso Portal
                  </Link>
                )}
              </div>
              <Link
                href="/contacto"
                onClick={() => setMobileOpen(false)}
                className="rounded-md bg-blue-700 px-4 py-2 text-center text-sm font-medium text-white"
              >
                Cotizar
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}