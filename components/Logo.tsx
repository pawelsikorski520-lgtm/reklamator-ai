import Link from 'next/link';

export default function Logo({ dark = false, href = '/' }: { dark?: boolean; href?: string }) {
  return (
    <Link href={href} className={`logo ${dark ? 'logo-dark' : ''}`} aria-label="Reklamator AI – strona główna">
      <span className="logo-mark logo-mark-img" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-reklamator-ai.png" alt="" width={38} height={38} />
      </span>
      <span className="logo-text">
        REKLAMATOR<span>AI</span>
      </span>
    </Link>
  );
}
