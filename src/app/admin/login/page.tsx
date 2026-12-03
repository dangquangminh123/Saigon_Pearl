import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/admin/auth/LoginForm';
import { verifyAdminServerSession } from '@/lib/api/server';

export default async function AdminLoginPage() {
  const session = await verifyAdminServerSession();
  if (session.status === 'authenticated') {
    redirect('/admin');
  }

  return <LoginForm backendUnconfigured={session.status === 'unconfigured'} />;
}
