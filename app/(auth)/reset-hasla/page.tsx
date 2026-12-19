import type { Metadata } from 'next';
import { ResetForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = { title: 'Nowe hasło', description: 'Ustaw nowe hasło do konta Reklamator AI.' };
export const dynamic = 'force-dynamic';

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <ResetForm token={token || ''} />;
}
