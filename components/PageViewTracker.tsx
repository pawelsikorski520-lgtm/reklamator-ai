'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith('/panel') || pathname.startsWith('/admin')) return;
    const timer = window.setTimeout(() => {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'page_view', path: pathname }),
        keepalive: true,
      }).catch(() => {});
    }, 300);
    return () => window.clearTimeout(timer);
  }, [pathname]);
  return null;
}
