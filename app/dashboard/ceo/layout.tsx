import type { ReactNode } from 'react';
import { RoleDashboardLayout } from '@/components/dashboard/RoleDashboardLayout';

export default function CeoLayout({ children }: { children: ReactNode }) {
  return <RoleDashboardLayout requiredRole="CEO">{children}</RoleDashboardLayout>;
}