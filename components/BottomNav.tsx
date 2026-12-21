'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, FileText, Home, MessageSquare, UserRound } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';

// getCurrentUser is server-only; instead we accept user via prop? Keep simple: render links.
export default function BottomNav() {
  const pathname = usePathname();
  const tabs = [
    { href: '/', label: 'Start', icon: Home, match: (p: string) => p === '/' },
    { href: '/generator', label: 'Nowa', icon: FileText, match: (p: string) => p.startsWith('/generator') },
    { href: '/asystent', label: 'Asystent', icon: MessageSquare, match: (p: string) => p.startsWith('/asystent') },
    { href: '/panel', label: 'Panel', icon: UserRound, match: (p: string) => p.startsWith('/panel') },
    { href: '/panel/kalendarz', label: 'Terminy', icon: CalendarDays, match: (p: string) => p.startsWith('/panel/kalendarz') },
  ];

  return (
    <nav className="bottom-nav" aria-label="Nawigacja aplikacji">
      {tabs.map((t) => {
        const active = t.match(pathname);
        const Icon = t.icon;
        return (
          <Link key={t.href} href={t.href} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
            <Icon size={20} />
            <span>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
