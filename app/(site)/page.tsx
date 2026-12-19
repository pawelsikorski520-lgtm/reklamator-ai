import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarDays,
  FileCheck2,
  Image as ImageIcon,
  LockKeyhole,
  MessageSquare,
  ScanLine,
  ShieldCheck,
  Sparkles,
  WandSparkles,
} from 'lucide-react';
import { getCategories, getFaqs, getPlans, getSettings, getTestimonials } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import PricingTable from '@/components/PricingTable';
import CategoryIcon from '@/components/Icon';
import { LEGAL_VERIFIED_AT } from '@/lib/legal';

export const dynamic = 'force-dynamic';

const QUICK_ACTIONS = [
  { href: '/generator', icon: FileCheck2, title: 'Nowa reklamacja', desc: 'Wybierz sprawę i wygeneruj pismo', color: 'green' },
  { href: '/asystent', icon: MessageSquare, title: 'Zapytaj asystenta', desc: 'Opisz sytuację, poznaj swoje prawa', color: 'navy' },
  { href: '/panel/dokumenty', icon: BadgeCheck, title: 'Moje dokumenty', desc: 'Historia i status spraw', color: 'navy' },
  { href: '/panel/kalendarz', icon: CalendarDays, title: 'Kalendarz', desc: 'Terminy i przypomnienia', color: 'navy' },
];

export default async function HomePage() {
  const [plans, categories, settings, user] = await Promise.all([
    Promise.resolve(getPlans(true)),
    Promise.resolve(getCategories(true)),
    Promise.resolve(getSettings()),
    getCurrentUser(),
  ]);
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const aiConfigured = Boolean(process.env.OPENAI_API_KEY);

  return (
    <>
      {/* APP-STYLE HERO — compact, no marketing fluff */}
      <section className="app-hero">
        <div className="wrap">
          <div className="app-hero-top">
            <div>
              <h1 className="app-hero-title">Reklamator AI</h1>
              <p className="app-hero-sub">Twoja reklamacja gotowa w kilka minut</p>
            </div>
            <div className="app-hero-actions">
              {user ? (
                <Link href={user.role === 'admin' ? '/admin' : '/panel'} className="btn btn-outline-light btn-sm">
                  {user.role === 'admin' ? 'Panel admina' : 'Mój panel'}
                </Link>
              ) : (
                <Link href="/logowanie" className="btn btn-ghost btn-sm" style={{ color: '#cbd8e4' }}>
                  Zaloguj się
                </Link>
              )}
              <Link href="/generator" className="btn btn-primary btn-sm">
                Nowa reklamacja <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          {/* QUICK ACTIONS — app-style grid */}
          <div className="app-quick-grid">
            {QUICK_ACTIONS.map((a) => (
              <Link key={a.href} href={a.href} className={`app-quick-card ${a.color}`}>
                <span className="app-quick-ico"><a.icon size={22} /></span>
                <div>
                  <b>{a.title}</b>
                  <small>{a.desc}</small>
                </div>
                <ArrowRight size={16} className="app-quick-arrow" />
              </Link>
            ))}
          </div>

          {/* TRUST STRIP — compact */}
          <div className="app-trust-strip">
            <span><ShieldCheck size={14} /> Zweryfikowane podstawy prawne</span>
            <span><LockKeyhole size={14} /> Szyfrowane dokumenty</span>
            <span><Sparkles size={14} /> {aiConfigured ? 'AI aktywne' : 'Tryb szablonowy'}</span>
            <span><BadgeCheck size={14} /> Stan na {LEGAL_VERIFIED_AT}</span>
          </div>
        </div>
      </section>

      {/* CATEGORIES — compact grid */}
      <section className="app-section">
        <div className="wrap">
          <div className="app-section-head">
            <h2>Dokumenty</h2>
            <Link href="/generator" className="app-link">Wszystkie <ArrowRight size={14} /></Link>
          </div>
          <div className="app-cat-grid">
            {categories.slice(0, 8).map((c) => (
              <Link key={c.slug} href={`/reklamacje/${c.slug}`} className="app-cat-card">
                <span className="app-cat-ico"><CategoryIcon name={c.icon} size={18} /></span>
                <span className="app-cat-name">{c.name}</span>
              </Link>
            ))}
          </div>
          {categories.length > 8 && (
            <div className="app-more-link">
              <Link href="/generator">Zobacz wszystkie {categories.length} kategorii <ArrowRight size={14} /></Link>
            </div>
          )}
        </div>
      </section>

      {/* FEATURES — compact list */}
      <section className="app-section app-section-alt">
        <div className="wrap">
          <div className="app-section-head">
            <h2>Funkcje</h2>
          </div>
          <div className="app-feat-list">
            {[
              { icon: ScanLine, title: 'Analiza zdjęć dokumentów', desc: 'AI odczyta paragon, fakturę, umowę', badge: 'PRO' },
              { icon: MessageSquare, title: 'Analiza odpowiedzi sklepu', desc: 'Wyjaśnimy, co oznacza odpowiedź', badge: 'PREMIUM' },
              { icon: WandSparkles, title: 'Edycja i korekta z AI', desc: 'Popraw język i ton pisma' },
              { icon: CalendarDays, title: 'Kalendarz i przypomnienia', desc: 'Terminy odpowiedzi i własne notatki' },
              { icon: FileCheck2, title: 'PDF, DOCX i kopiowanie', desc: 'Pobierz lub skopiuj jednym kliknięciem' },
              { icon: Bell, title: 'Historia spraw', desc: 'Wszystkie dokumenty w jednym miejscu' },
            ].map((f) => (
              <div key={f.title} className="app-feat-row">
                <span className="app-feat-ico"><f.icon size={18} /></span>
                <div className="app-feat-text">
                  <b>{f.title}</b>
                  <small>{f.desc}</small>
                </div>
                {f.badge && <span className={`badge ${f.badge === 'PRO' ? 'badge-navy' : 'badge-green'}`}>{f.badge}</span>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING — compact */}
      <section className="app-section">
        <div className="wrap">
          <div className="app-section-head">
            <h2>Cennik</h2>
            <Link href="/cennik" className="app-link">Szczegóły <ArrowRight size={14} /></Link>
          </div>
          <PricingTable plans={plans} isLoggedIn={Boolean(user)} paymentsConfigured={stripeConfigured} />
        </div>
      </section>

      {/* CTA — compact */}
      <section className="app-cta">
        <div className="wrap">
          <div className="app-cta-inner">
            <div>
              <h2>Gotowy, żeby zacząć?</h2>
              <p>Zacznij bezpłatnie — bez karty, bez konta.</p>
            </div>
            <div className="app-cta-buttons">
              <Link href="/generator" className="btn btn-primary btn-sm">Stwórz reklamację <ArrowRight size={15} /></Link>
              <Link href="/asystent" className="btn btn-outline-light btn-sm">Zapytaj asystenta</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}