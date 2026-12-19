import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import AdminShell from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { default: 'Panel administratora', template: '%s – Admin Reklamator AI' },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/admin');
  if (user.role !== 'admin') redirect('/panel');
  return <AdminShell admin={user}>{children}</AdminShell>;
}
