import type { ReactNode } from 'react';
import { RoleDashboardLayout } from '@/components/dashboard/RoleDashboardLayout';

export default function SoporteLayout({ children }: { children: ReactNode }) {
  return (
    <RoleDashboardLayout requiredRole="SOPORTE_TECNICO">{children}</RoleDashboardLayout>
  );
}