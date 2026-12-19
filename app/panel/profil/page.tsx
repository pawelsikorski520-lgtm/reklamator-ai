import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { formatDatePl } from '@/lib/format';
import ProfileForms from '@/components/panel/ProfileForms';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Profil i dane' };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/panel/profil');
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Profil i dane</h1>
          <p>Zmień dane osobowe, hasło lub usuń konto wraz z danymi. Konto utworzono {formatDatePl(user.createdAt, true)}.</p>
        </div>
      </div>
      <ProfileForms initial={{ name: user.name, email: user.email, address: user.address, city: user.city, postalCode: user.postalCode }} />
    </>
  );
}
