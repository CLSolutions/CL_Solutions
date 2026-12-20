import type { ReactNode } from 'react';
import { RoleDashboardLayout } from '@/components/dashboard/RoleDashboardLayout';

export default function DesarrolladorLayout({ children }: { children: ReactNode }) {
  return (
    <RoleDashboardLayout requiredRole="DESARROLLADOR">{children}</RoleDashboardLayout>
  );
}