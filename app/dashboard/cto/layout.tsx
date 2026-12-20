import type { ReactNode } from 'react';
import { RoleDashboardLayout } from '@/components/dashboard/RoleDashboardLayout';

export default function CtoLayout({ children }: { children: ReactNode }) {
  return <RoleDashboardLayout requiredRole="CTO">{children}</RoleDashboardLayout>;
}