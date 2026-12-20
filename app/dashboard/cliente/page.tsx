import type { ReactNode } from 'react';
import { RoleDashboardLayout } from '@/components/dashboard/RoleDashboardLayout';

export default function ClienteLayout({ children }: { children: ReactNode }) {
  return <RoleDashboardLayout requiredRole="CLIENTE">{children}</RoleDashboardLayout>;
}