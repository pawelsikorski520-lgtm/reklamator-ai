import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getCreditSummary } from '@/lib/db';
import PanelShell from '@/components/panel/PanelShell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { default: 'Mój panel', template: '%s – Reklamator AI' },
  robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/panel');
  const credits = await getCreditSummary(user.id);
  return <PanelShell user={user} credits={credits}>{children}</PanelShell>;
}
