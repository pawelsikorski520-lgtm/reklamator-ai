import Link from 'next/link';
import { ArrowLeft, FileText, Home, SearchX } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-16" style={{ background: 'var(--paper)' }}>
      <div className="text-center max-w-lg">
        <div className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-5" style={{ background: 'var(--green-soft)', color: 'var(--green-dark)' }}>
          <SearchX size={30} />
        </div>
        <div className="text-xs font-extrabold tracking-[.18em] uppercase mb-2" style={{ color: 'var(--green-dark)' }}>Błąd 404</div>
        <h1 className="text-3xl sm:text-4xl font-extrabold mb-3" style={{ fontFamily: 'var(--font-display)', color: 'var(--navy)' }}>Nie znaleźliśmy tej strony</h1>
        <p className="text-[.95rem] leading-relaxed mb-7" style={{ color: 'var(--muted)' }}>Strona mogła zostać przeniesiona lub usunięta. Sprawdź adres albo wróć na stronę główną. Jeśli szukasz konkretnego pisma, skorzystaj z generatora.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/" className="btn btn-primary"><Home size={16} /> Strona główna</Link>
          <Link href="/generator" className="btn btn-outline"><FileText size={16} /> Generator reklamacji</Link>
          <Link href="/faq" className="btn btn-ghost"><ArrowLeft size={16} /> Pomoc</Link>
        </div>
      </div>
    </main>
  );
}
