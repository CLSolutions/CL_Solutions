import { Suspense, type ReactNode } from 'react';
import { Navbar } from '@/components/public/Navbar';
import { Footer } from '@/components/public/Footer';
import { SiteHeaderSession } from '@/components/layout/SiteHeaderSession';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded bg-blue-700 px-4 py-2 text-white"
      >
        Saltar al contenido principal
      </a>
      <Navbar
        sessionSlot={
          <Suspense
            fallback={
              <div className="h-9 w-28 animate-pulse rounded-md bg-slate-200" />
            }
          >
            <SiteHeaderSession />
          </Suspense>
        }
      />
      <main id="contenido-principal" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}