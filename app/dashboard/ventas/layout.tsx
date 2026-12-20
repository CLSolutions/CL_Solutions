import type { ReactNode } from 'react';
import { RoleDashboardLayout } from '@/components/dashboard/RoleDashboardLayout';

export default function VentasLayout({ children }: { children: ReactNode }) {
  return <RoleDashboardLayout requiredRole="VENTAS">{children}</RoleDashboardLayout>;
}