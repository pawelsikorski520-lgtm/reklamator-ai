'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  CreditCard,
  FileQuestion,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Receipt,
  Settings,
  ShieldCheck,
  Star,
  Users,
  X,
} from 'lucide-react';
import Logo from '@/components/Logo';
import type { SafeUser } from '@/lib/auth';

const NAV = [
  { href: '/admin', label: 'Przegląd', icon: LayoutDashboard, exact: true },
  { href: '/admin/statystyki', label: 'Statystyki', icon: BarChart3 },
  { href: '/admin/uzytkownicy', label: 'Użytkownicy', icon: Users },
  { href: '/admin/platnosci', label: 'Płatności i przychody', icon: Receipt },
  { href: '/admin/cennik', label: 'Cennik i pakiety', icon: CreditCard },
  { href: '/admin/kategorie', label: 'Kategorie', icon: FolderTree },
  { href: '/admin/tresci', label: 'Treści i FAQ', icon: FileQuestion },
  { href: '/admin/opinie', label: 'Opinie', icon: Star },
  { href: '/admin/zgloszenia', label: 'Zgłoszenia', icon: MessageSquareWarning },
  { href: '/admin/konfiguracja', label: 'Konfiguracja i treści', icon: Settings },
];

const TITLES: Record<string, string> = {
  '/admin': 'Przegląd',
  '/admin/statystyki': 'Statystyki',
  '/admin/uzytkownicy': 'Użytkownicy',
  '/admin/platnosci': 'Płatności i przychody',
  '/admin/cennik': 'Cennik i pakiety',
  '/admin/kategorie': 'Kategorie',
  '/admin/tresci': 'Treści i FAQ',
  '/admin/opinie': 'Opinie',
  '/admin/zgloszenia': 'Zgłoszenia',
  '/admin/konfiguracja': 'Konfiguracja i treści',
};

export default function AdminShell({ admin, children }: { admin: SafeUser; children: React.ReactNode }) {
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

  return (
    <div className="admin-shell">
      <div className={`panel-overlay ${open ? 'open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />
      <aside className={`admin-sidebar ${open ? 'open' : ''}`} aria-label="Nawigacja administratora">
        <Logo href="/admin" />
        <span className="admin-tag"><ShieldCheck size={13} /> Administrator</span>
        <nav className="panel-nav">
          {NAV.map((n) => {
            const active = n.exact ? pathname === n.href : pathname.startsWith(n.href);
            const Icon = n.icon;
            return (
              <Link key={n.href} href={n.href} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
                <Icon size={16} /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="panel-user">
          <div className="panel-user-row">
            <span className="avatar">{admin.name.slice(0, 1).toUpperCase() || 'A'}</span>
            <div className="min-w-0">
              <b>{admin.name || 'Administrator'}</b>
              <small>{admin.email}</small>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Link href="/panel" className="btn btn-outline-light btn-sm btn-block">Panel użytkownika</Link>
            <button type="button" className="btn btn-outline-light btn-sm btn-block" onClick={() => void logout()}><LogOut size={15} /> Wyloguj się</button>
          </div>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-top">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" className="btn btn-outline btn-sm panel-mobile-toggle" onClick={() => setOpen(true)} aria-label="Otwórz menu">
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="panel-top-title">{TITLES[pathname] || 'Panel administratora'}</div>
          </div>
          <div className="panel-top-actions">
            <Link href="/" className="btn btn-outline btn-sm hide-mobile" target="_blank" rel="noopener noreferrer">Podgląd strony</Link>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
