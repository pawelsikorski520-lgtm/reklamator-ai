import type { Metadata } from 'next';
import { ForgotForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = { title: 'Reset hasła', description: 'Ustaw nowe hasło do konta Reklamator AI.' };

export default function ForgotPage() {
  return <ForgotForm />;
}
