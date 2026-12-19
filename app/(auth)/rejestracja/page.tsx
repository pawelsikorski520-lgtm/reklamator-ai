import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/auth/AuthForms';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Rejestracja', description: 'Załóż bezpłatne konto w Reklamator AI.' };
export const dynamic = 'force-dynamic';

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(user.role === 'admin' ? '/admin' : '/panel');
  return <RegisterForm next={next} />;
}
