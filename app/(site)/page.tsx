import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  CircleCheck,
  Copy,
  Download,
  FileCheck2,
  Image as ImageIcon,
  LockKeyhole,
  MessageSquare,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Star,
  WandSparkles,
} from 'lucide-react';
import { getCategories, getFaqs, getPlans, getSettings, getTestimonials } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import PricingTable from '@/components/PricingTable';
import CategoryIcon from '@/components/Icon';
import { LEGAL_VERIFIED_AT } from '@/lib/legal';

export const dynamic = 'force-dynamic';

const STEPS = [
  { n: '01', title: 'Opisz problem', text: 'Wybierz rodzaj sprawy i odpowiedz na kilka prostych pytań. Nie musisz znać paragrafów ani urzędowego języka.', icon: MessageSquare },
  { n: '02', title: 'AI analizuje sprawę', text: 'Wskazujemy możliwe podstawy prawne z zweryfikowanej bazy i wyjaśniamy Twoje prawa prostym językiem.', icon: ScanLine },
  { n: '03', title: 'Wybierz pakiet', text: 'Bezpłatna analiza nic nie kosztuje. Za pełne pismo płacisz jednorazowo — dopiero po potwierdzeniu płatności.', icon: BadgeCheck },
  { n: '04', title: 'Pobierz i wyślij', text: 'Edytuj dokument, skopiuj treść lub pobierz PDF (DOCX w Premium i PRO) i wyślij do sprzedawcy.', icon: FileCheck2 },
];

const EXTRA_FEATURES = [
  { icon: ScanLine, title: 'Analiza zdjęć dokumentów', text: 'Wgraj paragon, fakturę, umowę lub kartę gwarancyjną. AI odczyta dane, a Ty możesz je poprawić przed użyciem w piśmie.', badge: 'PRO' },
  { icon: MessageSquare, title: 'Analiza odpowiedzi sklepu', text: 'Wklej lub dodaj zdjęcie odpowiedzi sprzedawcy. Wyjaśnimy, co oznacza, czy odniesiono się do żądania i jakie kroki możesz podjąć.', badge: 'PREMIUM' },
  { icon: Bell, title: 'Kalendarz i przypomnienia', text: 'Zapisuj daty złożenia pism, przewidywane terminy odpowiedzi i własne przypomnienia. Terminy sugerujemy tylko dla zweryfikowanych kategorii.', badge: '' },
  { icon: WandSparkles, title: 'Edycja i korekta z AI', text: 'Popraw język i ton pisma, dopisz szczegóły albo poproś AI o lepszą wersję. Zachowujemy strukturę i podstawę prawną.', badge: '' },
  { icon: Copy, title: 'PDF, DOCX i kopiowanie', text: 'Pobierz gotowe pismo w formacie PDF lub DOCX (zależnie od pakietu) albo skopiuj treść do e-maila jednym kliknięciem.', badge: '' },
  { icon: Download, title: 'Historia i wyszukiwarka', text: 'Wszystkie sprawy masz w jednym panelu. Szukaj po tytule i treści, filtruj po statusie, oceniaj dokumenty i wracaj do nich w każdej chwili.', badge: '' },
];

export default async function HomePage() {
  const [plans, categories, faqs, testimonials, settings, user] = await Promise.all([
    Promise.resolve(getPlans(true)),
    Promise.resolve(getCategories(true)),
    Promise.resolve(getFaqs(true)),
    Promise.resolve(getTestimonials(true)),
    Promise.resolve(getSettings()),
    getCurrentUser(),
  ]);
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const aiConfigured = Boolean(process.env.OPENAI_API_KEY);
  const titleLines = (settings.hero_title || 'Twoje prawa.\nNasza technologia.\nTwoja reklamacja gotowa w kilka minut.').split('\n').filter(Boolean);

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Reklamator AI',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: 'pl-PL',
    description: 'Generator reklamacji i asystent praw konsumenta z weryfikowaną bazą przepisów.',
    offers: plans
      .filter((p) => p.active && p.price_grosze > 0)
      .map((p) => ({ '@type': 'Offer', name: p.name, price: (p.price_grosze / 100).toFixed(2), priceCurrency: 'PLN' })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      {/* HERO */}
      <section className="hero">
        <div className="wrap">
          <div className="hero-grid">
            <div className="animate-rise">
              <div className="hero-badge">
                <span className="dot" /> {settings.hero_badge}
              </div>
              <h1 className="hero-title">
                {titleLines.map((line, i) => (
                  <span key={i} className={i === 1 ? 'accent' : undefined}>
                    {line}
                    {i < titleLines.length - 1 && <br />}
                  </span>
                ))}
              </h1>
              <p className="hero-sub">{settings.hero_subtitle}</p>
              <div className="hero-cta">
                <Link href="/generator" className="btn btn-primary btn-lg">
                  Stwórz reklamację <ArrowRight size={18} />
                </Link>
                <Link href="/asystent" className="btn btn-outline-light btn-lg">
                  Sprawdź swoje prawa
                </Link>
              </div>
              <div className="hero-trust">
                <span><ShieldCheck size={16} /> Zweryfikowane podstawy prawne</span>
                <span><LockKeyhole size={16} /> Szyfrowane dokumenty</span>
                <span><Sparkles size={16} /> {aiConfigured ? 'Silnik AI aktywny' : 'Tryb szablonowy — AI wymaga klucza'}</span>
              </div>
            </div>

            <div className="hero-visual animate-rise delay-2" aria-hidden="true">
              <div className="hero-glow" />
              <div className="paper-preview">
                <div className="pp-top">
                  <span>Reklamacja • wzór</span>
                  <b>Reklamator AI</b>
                </div>
                <div className="pp-title">Reklamacja telefonu</div>
                <div className="pp-sub">DOTYCZY: Reklamacja – smartfon XYZ 256 GB</div>
                <div className="pp-line dark w-50" />
                <div className="pp-line w-90" /><div className="pp-line w-70" /><div className="pp-line w-90" />
                <div className="pp-block">
                  <strong><BadgeCheck size={14} /> Podstawa prawna · zweryfikowana</strong>
                  <p>Niezgodność towaru z umową — art. 43a–43e ustawy o prawach konsumenta. Sprzedawca ma 14 dni na odpowiedź.</p>
                </div>
                <div className="pp-block">
                  <strong><FileCheck2 size={14} /> Żądanie konsumenta</strong>
                  <p>Wymiana urządzenia na wolne od wad albo zwrot pełnej ceny.</p>
                </div>
                <div className="pp-sign">
                  <div>
                    <div className="sign-line" />
                    <small>podpis konsumenta</small>
                  </div>
                  <small>PDF · DOCX · edycja</small>
                </div>
              </div>
              <div className="hero-float f1">
                <span className="ico"><FileCheck2 size={16} /></span>
                <span>Pismo gotowe<small>w kilka minut</small></span>
              </div>
              <div className="hero-float f2">
                <span className="ico"><CalendarDays size={16} /></span>
                <span>Termin odpowiedzi<small>14 dni · art. 7a</small></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PASEK ZAUFANIA */}
      <section className="home-features">
        <div className="wrap">
          <div className="home-features-grid">
            <div className="home-feature">
              <span className="ico"><ShieldCheck size={20} /></span>
              <div><b>Prawo, nie zgadywanie</b><p>Zamknięta baza przepisów z oficjalnych tekstów. Stan na {LEGAL_VERIFIED_AT}.</p></div>
            </div>
            <div className="home-feature">
              <span className="ico"><Sparkles size={20} /></span>
              <div><b>AI, które pisze za Ciebie</b><p>Profesjonalne pismo na podstawie Twojego opisu — bez prawniczego żargonu.</p></div>
            </div>
            <div className="home-feature">
              <span className="ico"><Download size={20} /></span>
              <div><b>PDF, DOCX i kopiowanie</b><p>Wyślij e-mailem lub wydrukuj. Dokument możesz edytować przed wysłaniem.</p></div>
            </div>
            <div className="home-feature">
              <span className="ico"><LockKeyhole size={20} /></span>
              <div><b>Twoje dane pod kontrolą</b><p>Szyfrowanie dokumentów, ograniczony dostęp i możliwość usunięcia konta oraz plików.</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* JAK TO DZIAŁA */}
      <section className="section" id="jak-to-dziala">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Jak to działa</span>
              <h2 className="section-title mt-4">Od problemu do gotowego pisma <em>w cztery kroki</em></h2>
            </div>
            <p className="section-lead">Nie musisz wiedzieć, która ustawa ma zastosowanie. Wystarczy, że opowiesz, co się stało — resztą zajmie się aplikacja.</p>
          </div>
          <div className="steps-grid">
            {STEPS.map((s, i) => (
              <div key={s.n} className={`step-card animate-rise delay-${Math.min(i, 3)}`}>
                <s.icon size={22} className="step-ico" aria-hidden="true" />
                <span className="num">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DOKUMENTY */}
      <section className="section" id="dokumenty" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Dostępne dokumenty</span>
              <h2 className="section-title mt-4">Wybierz rodzaj sprawy.<br /><em>My przygotujemy pismo.</em></h2>
            </div>
            <p className="section-lead">12 kategorii spraw konsumenckich. Każda ma własną stronę z wyjaśnieniem praw, listą dowodów i zweryfikowanymi podstawami prawnymi.</p>
          </div>
          <div className="cat-grid">
            {categories.map((c) => (
              <Link key={c.slug} href={`/reklamacje/${c.slug}`} className="cat-card">
                <span className="ico"><CategoryIcon name={c.icon} size={21} /></span>
                <h3>{c.name}</h3>
                <p>{c.description}</p>
                <span className="more">Sprawdź i napisz pismo <ArrowRight size={14} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ASYSTENT */}
      <section className="section assistant-band">
        <div className="wrap">
          <div className="assistant-split">
            <div>
              <span className="eyebrow eyebrow-light">Inteligentny asystent</span>
              <h2 className="section-title mt-4">Nie wiesz, od czego zacząć? <em>Zapytaj asystenta.</em></h2>
              <p className="section-lead mt-5">Opisz sytuację swoimi słowami. Asystent wyjaśni, jakie masz prawa, wskaże możliwe podstawy prawne i podpowie, którą drogę reklamacji wybrać.</p>
              <ul className="assistant-points">
                <li><span className="tick"><Check size={13} strokeWidth={3} /></span> Odpowiada prostym językiem — bez łaciny i prawniczego żargonu.</li>
                <li><span className="tick"><Check size={13} strokeWidth={3} /></span> Nie wymyśla przepisów ani terminów. Korzysta tylko z naszej zweryfikowanej bazy.</li>
                <li><span className="tick"><Check size={13} strokeWidth={3} /></span> Wyraźnie mówi, kiedy sprawa wymaga konsultacji z prawnikiem.</li>
              </ul>
              <div className="flex flex-wrap gap-3">
                <Link href="/asystent" className="btn btn-primary">Zapytaj asystenta <ArrowRight size={17} /></Link>
                <Link href="/generator" className="btn btn-outline-light">Przejdź do generatora</Link>
              </div>
            </div>
            <div className="chat-mock" aria-hidden="true">
              <div className="chat-mock-top">
                <span className="avatar"><Sparkles size={17} /></span>
                <div><b>Asystent praw konsumenta</b><small>REKLAMATOR AI · odpowiedź na podstawie zweryfikowanej bazy</small></div>
              </div>
              <div className="mock-bubble user">Kupiłem laptopa 4 miesiące temu. Ekran miga, a sklep twierdzi, że mogę tylko skorzystać z gwarancji producenta. Co mogę zrobić?</div>
              <div className="mock-bubble bot">
                <strong>Nie musisz iść do producenta.</strong> Za niezgodność towaru z umową odpowiada sprzedawca. Sklep powinien przyjąć reklamację i odpowiedzieć w ciągu 14 dni. Możesz żądać naprawy albo wymiany, a jeśli wada jest istotna — obniżenia ceny lub zwrotu pieniędzy.
                <div className="mock-source"><span>art. 43a–43e u.p.k.</span><span>art. 7a u.p.k.</span><span>14 dni na odpowiedź</span></div>
              </div>
              <div className="mock-bubble user">A jeśli odmówią?</div>
              <div className="mock-bubble bot">
                Nie odpowiedzieli w terminie? Reklamację uważa się za uznaną. Przy odmowie możesz poprosić rzecznika konsumentów o interwencję albo skierować sprawę do sądu.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DODATKOWE FUNKCJE */}
      <section className="section">
        <div className="wrap">
          <div className="section-head section-head-center">
            <div>
              <span className="eyebrow">Więcej niż generator</span>
              <h2 className="section-title mt-4">Wszystko, czego potrzebujesz, <em>żeby wygrać z procedurami</em></h2>
              <p className="section-lead mt-4">Od analizy zdjęć paragonu po odpowiedź na odmowę sprzedawcy. Funkcje oznaczone pakietem są dostępne po zakupie odpowiedniego planu.</p>
            </div>
          </div>
          <div className="feat-grid">
            {EXTRA_FEATURES.map((f, i) => (
              <div key={f.title} className={`feat-card ${i === 0 ? 'dark' : ''}`}>
                <span className="ico"><f.icon size={22} /></span>
                <h3 className="flex flex-wrap items-center gap-2">{f.title}{f.badge && <span className={`badge ${i === 0 ? 'badge-green' : 'badge-navy'}`}>{f.badge}</span>}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CENNIK */}
      <section className="section pricing-section" id="cennik">
        <div className="wrap">
          <div className="section-head section-head-center">
            <div>
              <span className="eyebrow">Cennik</span>
              <h2 className="section-title mt-4">Płacisz tylko za to, <em>czego potrzebujesz</em></h2>
              <p className="section-lead mt-4">Zacznij bezpłatnie. Pełne pismo kupisz jednorazowo — bez subskrypcji i ukrytych opłat.</p>
            </div>
          </div>
          <PricingTable plans={plans} isLoggedIn={Boolean(user)} paymentsConfigured={stripeConfigured} />
          <p className="text-center text-xs text-[color:var(--muted-2)] mt-6">
            Silnik AI: {aiConfigured ? 'aktywny (OpenAI)' : 'tryb szablonowy — administrator może dodać klucz OPENAI_API_KEY'}. Płatności: {stripeConfigured ? 'Stripe aktywny' : 'Stripe wymaga konfiguracji'}.
          </p>
        </div>
      </section>

      {/* OPINIE — tylko prawdziwe, zatwierdzone w panelu administratora */}
      {testimonials.length > 0 && (
        <section className="section" id="opinie">
          <div className="wrap">
            <div className="section-head section-head-center">
              <div>
                <span className="eyebrow">Opinie użytkowników</span>
                <h2 className="section-title mt-4">Prawdziwe historie, <em>prawdziwi ludzie</em></h2>
              </div>
            </div>
            <div className="testimonial-grid">
              {testimonials.map((t) => (
                <div key={t.id} className="testimonial">
                  <div className="stars" aria-label={`Ocena ${t.rating} z 5`}>
                    {Array.from({ length: t.rating }).map((_, i) => <Star key={i} size={15} fill="currentColor" />)}
                  </div>
                  <p>„{t.content}”</p>
                  <b>{t.author}</b>
                  <small>{t.city}</small>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="section" id="faq" style={{ paddingTop: testimonials.length ? 0 : undefined }}>
        <div className="wrap">
          <div className="section-head section-head-center">
            <div>
              <span className="eyebrow">FAQ</span>
              <h2 className="section-title mt-4">Najczęściej zadawane <em>pytania</em></h2>
            </div>
          </div>
          <div className="faq-list">
            {faqs.map((f, i) => (
              <details key={f.id} className="faq-item" open={i === 0}>
                <summary>
                  <span>{f.question}</span>
                  <ChevronDown size={18} className="chev" />
                </summary>
                <div className="faq-answer">{f.answer}</div>
              </details>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link href="/faq" className="link">Zobacz wszystkie pytania i odpowiedzi</Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24">
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>Twoja reklamacja może być gotowa za kilka minut.</h2>
              <p>Opisz sprawę, sprawdź podstawy prawne i pobierz profesjonalne pismo. Zacznij bezpłatnie — bez karty.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/generator" className="btn btn-primary btn-lg">Stwórz reklamację <ArrowRight size={18} /></Link>
              <Link href="/przyklad-dokumentu" className="btn btn-outline-light btn-lg">Zobacz przykład</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
