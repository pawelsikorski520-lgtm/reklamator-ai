import Link from 'next/link';
import Logo from '@/components/Logo';
import { ShieldCheck, Sparkles } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-wrap">
      <aside className="auth-side">
        <Logo href="/" />
        <div>
          <span className="eyebrow eyebrow-light">Reklamator AI</span>
          <h2 className="mt-5">Twoje prawa.<br />Nasza technologia.<br /><em>Twój spokój.</em></h2>
          <p>Załóż bezpłatne konto, aby zapisywać sprawy, korzystać z analizy wstępnej i wracać do dokumentów w każdej chwili.</p>
        </div>
        <div className="auth-quote">
          <Sparkles size={17} className="mb-2 text-[color:var(--green-bright)]" />
          „Dobra reklamacja to nie lista pretensji, lecz jasno opisany problem, konkretne żądanie i właściwa podstawa prawna.”
          <b>Zasada Reklamator AI</b>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#8799ad]">
          <ShieldCheck size={14} /> Szyfrowane dokumenty · RODO · usunięcie konta jednym kliknięciem
        </div>
      </aside>
      <main className="auth-main">
        <Link href="/" className="auth-back" style={{ position: 'absolute', top: 24, left: 24 }}>
          <span aria-hidden="true">←</span> Wróć na stronę główną
        </Link>
        {children}
      </main>
    </div>
  );
}
