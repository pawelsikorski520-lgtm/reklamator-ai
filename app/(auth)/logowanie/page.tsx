import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/AuthForms';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Logowanie', description: 'Zaloguj się do Reklamator AI.' };
export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(user.role === 'admin' ? '/admin' : '/panel');
  return <LoginForm next={next} />;
}
