'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CalendarDays,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import Logo from '@/components/Logo';
import type { SafeUser } from '@/lib/auth';
import type { CreditSummary } from '@/lib/db';

const NAV = [
  { href: '/panel', label: 'Pulpit', icon: LayoutDashboard, exact: true },
  { href: '/panel/dokumenty', label: 'Moje dokumenty', icon: FileText },
  { href: '/panel/kalendarz', label: 'Kalendarz i terminy', icon: CalendarDays },
  { href: '/panel/platnosci', label: 'Płatności i pakiety', icon: CreditCard },
  { href: '/panel/profil', label: 'Profil i dane', icon: UserRound },
];

const TITLES: Record<string, string> = {
  '/panel': 'Pulpit',
  '/panel/dokumenty': 'Moje dokumenty',
  '/panel/kalendarz': 'Kalendarz i terminy',
  '/panel/platnosci': 'Płatności i pakiety',
  '/panel/profil': 'Profil i dane',
};

function titleFor(pathname: string): string {
  if (pathname.startsWith('/panel/dokumenty/')) return 'Dokument';
  return TITLES[pathname] || 'Panel';
}

export default function PanelShell({ user, credits, children }: { user: SafeUser; credits: CreditSummary; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  async function logout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    router.push('/');
    router.refresh();
  }

  const initials = user.name.trim().split(/\s+/).map((s) => s[0]).slice(0, 2).join('').toUpperCase() || 'U';

  return (
    <div className="panel-shell">
      <div className={`panel-overlay ${open ? 'open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />
      <aside className={`panel-sidebar ${open ? 'open' : ''}`} aria-label="Nawigacja panelu">
        <Logo href="/panel" />
        <div className="panel-nav-label">Mój panel</div>
        <nav className="panel-nav">
          {NAV.map((n) => {
            const active = n.exact ? pathname === n.href : pathname.startsWith(n.href);
            const Icon = n.icon;
            return (
              <Link key={n.href} href={n.href} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
                <Icon size={17} /> {n.label}
                {n.href === '/panel/dokumenty' && credits.complaint > 0 && <span className="nav-count">{credits.complaint} do użycia</span>}
              </Link>
            );
          })}
        </nav>
        <div className="panel-nav-label">Twórz</div>
        <nav className="panel-nav">
          <Link href="/generator"><Plus size={17} /> Nowa reklamacja</Link>
          <Link href="/asystent"><Sparkles size={17} /> Asystent praw</Link>
          {user.role === 'admin' && <Link href="/admin"><ShieldCheck size={17} /> Panel administratora</Link>}
        </nav>
        <div className="panel-user">
          <div className="panel-user-row">
            <span className="avatar">{initials}</span>
            <div className="min-w-0">
              <b>{user.name || 'Użytkownik'}</b>
              <small>{user.email}</small>
            </div>
          </div>
          <button type="button" className="btn btn-outline-light btn-sm btn-block" onClick={() => void logout()}>
            <LogOut size={15} /> Wyloguj się
          </button>
        </div>
      </aside>

      <div className="panel-main">
        <header className="panel-top">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" className="btn btn-outline btn-sm panel-mobile-toggle" onClick={() => setOpen(true)} aria-label="Otwórz menu">
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="panel-top-title">{titleFor(pathname)}</div>
          </div>
          <div className="panel-top-actions">
            <Link href="/cennik" className="credit-pill hide-mobile" title="Dokumenty do wygenerowania w Twoim pakiecie">
              <Sparkles size={14} /> Dokumenty: {credits.complaint}
            </Link>
            <Link href="/generator" className="btn btn-primary btn-sm"><Plus size={16} /> <span className="hide-mobile">Nowa reklamacja</span></Link>
          </div>
        </header>
        <main className="panel-content">{children}</main>
      </div>
    </div>
  );
}
