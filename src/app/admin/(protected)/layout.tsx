import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminShell, SessionRefreshBootstrap } from '@/components/admin/AdminShell';
import { AdminUpstreamFallback } from '@/features/admin/auth/LoginForm';
import { verifyAdminServerSession } from '@/lib/api/server';

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  const session = await verifyAdminServerSession();

  if (session.status === 'unauthenticated') {
    redirect('/admin/login');
  }

  if (session.status === 'needs_refresh') {
    return <SessionRefreshBootstrap />;
  }

  if (session.status === 'unconfigured' || session.status === 'upstream_unavailable') {
    return <AdminUpstreamFallback reason={session.status} />;
  }

  return (
    <AdminShell admin={session.admin} csrfToken={session.csrfToken}>
      {children}
    </AdminShell>
  );
}
