import type { ReactNode } from 'react';
import { RoleDashboardLayout } from '@/components/dashboard/RoleDashboardLayout';

export default function RrhhLayout({ children }: { children: ReactNode }) {
  return <RoleDashboardLayout requiredRole="RRHH">{children}</RoleDashboardLayout>;
}