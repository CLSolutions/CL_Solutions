import type { ReactNode } from 'react';
import { RoleDashboardLayout } from '@/components/dashboard/RoleDashboardLayout';

export default function CooLayout({ children }: { children: ReactNode }) {
  return <RoleDashboardLayout requiredRole="COO">{children}</RoleDashboardLayout>;
}