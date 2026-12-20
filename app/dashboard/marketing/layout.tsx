import type { ReactNode } from 'react';
import { RoleDashboardLayout } from '@/components/dashboard/RoleDashboardLayout';

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return <RoleDashboardLayout requiredRole="MARKETING">{children}</RoleDashboardLayout>;
}