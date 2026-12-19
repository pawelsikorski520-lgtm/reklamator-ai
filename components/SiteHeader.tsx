'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Menu, X } from 'lucide-react';
import Logo from './Logo';

const NAV = [
  { href: '/generator', label: 'Generator' },
  { href: '/asystent', label: 'Asystent praw' },
  { href: '/#dokumenty', label: 'Dokumenty' },
  { href: '/poradniki', label: 'Poradniki' },
  { href: '/cennik', label: 'Cennik' },
  { href: '/#faq', label: 'FAQ' },
];

export default function SiteHeader({ user }: { user: { name: string; role: string } | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="site-header app-bar">
      <div className="wrap site-header-inner">
        <Logo />
        <nav className="site-nav" aria-label="Nawigacja główna">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="site-actions">
          {user ? (
            <Link href={user.role === 'admin' ? '/admin' : '/panel'} className="btn btn-outline-light btn-sm hide-mobile">
              {user.role === 'admin' ? 'Panel admina' : 'Mój panel'}
            </Link>
          ) : (
            <Link href="/logowanie" className="btn btn-ghost btn-sm hide-mobile" style={{ color: '#cbd8e4' }}>
              Zaloguj się
            </Link>
          )}
          <Link href="/generator" className="btn btn-primary btn-sm hide-mobile">
            Stwórz reklamację <ArrowRight size={15} />
          </Link>
          <button
            type="button"
            className="site-mobile-toggle"
            aria-label={open ? 'Zamknij menu' : 'Otwórz menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="site-mobile">
          <div className="wrap">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {item.label} <ArrowRight size={15} />
              </Link>
            ))}
            {user ? (
              <Link href={user.role === 'admin' ? '/admin' : '/panel'} onClick={() => setOpen(false)}>
                {user.role === 'admin' ? 'Panel administratora' : 'Mój panel'} <ArrowRight size={15} />
              </Link>
            ) : (
              <Link href="/logowanie" onClick={() => setOpen(false)}>
                Zaloguj się <ArrowRight size={15} />
              </Link>
            )}
            <Link href="/generator" className="btn btn-primary btn-block" onClick={() => setOpen(false)}>
              Stwórz reklamację <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
