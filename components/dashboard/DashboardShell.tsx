'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Package,
  Building2,
  FileBarChart2,
  DatabaseBackup,
  Sparkles,
  HelpCircle,
  UserCircle,
  Settings,
  Cpu,
  Code2,
  Headphones,
  Briefcase,
  UserCheck,
  Megaphone,
  Menu,
  X,
  ChevronRight,
  Home,
} from 'lucide-react';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { UserHeaderAvatar } from '@/components/profile/UserHeaderAvatar';
import type { DashboardNavItem } from '@/lib/dashboard/navigation';

const ICON_MAP: Record<DashboardNavItem['icon'], React.ComponentType<{ className?: string }>> = {
  resumen: LayoutDashboard,
  usuarios: Users,
  inventario: Package,
  administracion: Building2,
  reportes: FileBarChart2,
  backup: DatabaseBackup,
  ia: Sparkles,
  ayuda: HelpCircle,
  perfil: UserCircle,
  operaciones: Settings,
  tecnologia: Cpu,
  codigo: Code2,
  soporte: Headphones,
  ventas: Briefcase,
  rrhh: UserCheck,
  marketing: Megaphone,
};

interface DashboardShellProps {
  roleCode: string;
  roleLabel: string;
  fullName: string;
  avatarUrl: string | null;
  navItems: DashboardNavItem[];
  children: ReactNode;
}

export function DashboardShell({
  roleCode,
  roleLabel,
  fullName,
  avatarUrl,
  navItems,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentItem =
    navItems.find((item) => item.href === pathname) ??
    navItems.find((item) => pathname.startsWith(item.href) && item.href !== navItems[0]?.href) ??
    navItems[0];

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface text-brand-navy">
      {/* Skip link de accesibilidad */}
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-blue focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Saltar al contenido principal
      </a>

      {/* Header global consistente */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-brand-navy text-white shadow-sm">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              title={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
              className="rounded-lg p-2 text-white/85 transition hover:bg-white/10 lg:hidden"
            >
              {sidebarOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <Link
              href={navItems[0]?.href ?? '/'}
              className="flex items-center gap-3"
              title="Ir al resumen del panel"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-sm font-black tracking-tight ring-1 ring-white/20">
                CL
              </span>
              <div>
                <p className="text-sm font-bold leading-tight tracking-tight">
                  CL SOLUTIONS
                </p>
                <p className="text-[11px] text-white/75">{roleLabel}</p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/"
              title="Ir al sitio público principal"
              aria-label="Ir al sitio público principal"
              className="hidden items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/10 sm:inline-flex"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sitio principal</span>
            </Link>

            <UserHeaderAvatar
              fullName={fullName}
              subtitle={roleCode}
              initialAvatarUrl={avatarUrl}
            />
            <LogoutButton />
          </div>
        </div>

        {/* Barra de ubicación actual (Breadcrumb — Ítem #18) */}
        <div className="border-t border-white/10 bg-black/15 px-4 py-1.5 text-xs text-white/80 sm:px-6">
          <nav aria-label="Ruta de navegación" className="flex items-center gap-1.5">
            <span>Portal Corporativo</span>
            <ChevronRight className="h-3 w-3 text-white/50" aria-hidden="true" />
            <span>{roleLabel}</span>
            {currentItem && (
              <>
                <ChevronRight className="h-3 w-3 text-white/50" aria-hidden="true" />
                <span className="font-semibold text-white">{currentItem.label}</span>
              </>
            )}
          </nav>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Overlay móvil */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar multipágina */}
        <aside
          aria-label="Menú lateral del panel"
          className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-brand-border bg-white pt-24 transition-transform lg:static lg:translate-x-0 lg:pt-4 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <nav className="flex-1 space-y-1 px-3 py-2">
            {navItems.map((item) => {
              const Icon = ICON_MAP[item.icon];
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  title={item.description}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-navy text-white shadow-sm'
                      : 'text-brand-muted hover:bg-brand-surface hover:text-brand-navy'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Cuerpo principal */}
        <main
          id="contenido-principal"
          className="flex-1 overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* Footer global consistente (Ítems #1, #12 y #13) */}
      <footer className="border-t border-brand-border bg-white px-6 py-4 text-xs text-brand-muted">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
          <p>
            © {new Date().getFullYear()} CL Solutions. Todos los derechos reservados.
          </p>
          <p>
            Iconografía de interfaz: Lucide Icons (licencia ISC).
          </p>
        </div>
      </footer>
    </div>
  );
}