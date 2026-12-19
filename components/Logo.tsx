import Link from 'next/link';
import { Scale } from 'lucide-react';

export default function Logo({ dark = false, href = '/' }: { dark?: boolean; href?: string }) {
  return (
    <Link href={href} className={`logo ${dark ? 'logo-dark' : ''}`} aria-label="Reklamator AI – strona główna">
      <span className="logo-mark" aria-hidden="true">
        <Scale size={21} strokeWidth={2.4} />
      </span>
      <span className="logo-text">
        REKLAMATOR<span>AI</span>
      </span>
    </Link>
  );
}
