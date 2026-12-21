import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import PageViewTracker from '@/components/PageViewTracker';
import BottomNav from '@/components/BottomNav';
import { getCurrentUser } from '@/lib/auth';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <>
      <SiteHeader user={user ? { name: user.name, role: user.role } : null} />
      <main className="site-main">{children}</main>
      <SiteFooter />
      <BottomNav />
      <PageViewTracker />
    </>
  );
}
