import { CheckCircle2, CircleAlert, Save, ShieldCheck } from 'lucide-react';
import { getConfigStatus, getSettings } from '@/lib/db';
import { adminSaveSettings } from '@/app/admin/actions';
import Flash from '@/components/admin/Flash';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ msg?: string; blad?: string }> }) {
  const sp = await searchParams;
  const s = await getSettings();
  const c = getConfigStatus();

  const envRows: { label: string; key: string; ok: boolean; note: string }[] = [
    { label: 'Model AI (OpenAI-compatible)', key: 'OPENAI_API_KEY', ok: c.ai, note: c.ai ? `Aktywny, model: ${c.aiModel} (${c.aiBaseUrl}). Funkcje AI działają.` : 'Brak klucza — aplikacja działa w trybie szablonowym. Analiza odpowiedzi, odwołania, OCR i korekta AI wymagają klucza.' },
    { label: 'Płatności Stripe — klucz tajny', key: 'STRIPE_SECRET_KEY', ok: c.stripe, note: c.stripe ? 'Klucz obecny. Checkout tworzy sesje Stripe w PLN.' : 'Brak klucza — checkout zwraca błąd PAYMENTS_NOT_CONFIGURED. Dokumenty premium nie są udostępniane.' },
    { label: 'Płatności Stripe — webhook', key: 'STRIPE_WEBHOOK_SECRET', ok: c.stripeWebhook, note: c.stripeWebhook ? 'Sekret webhooka obecny. Zdarzenia są weryfikowane podpisem.' : `Brak sekretu. Skonfiguruj webhook pod adresem ${c.appUrl}/api/payments/webhook (zdarzenia: checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired).` },
    { label: 'E-mail transakcyjny (Resend)', key: 'RESEND_API_KEY', ok: c.email, note: c.email ? `Wysyłka aktywna. Nadawca: ${c.emailFrom || '(ustaw EMAIL_FROM)'}.` : 'Brak klucza — reset hasła zwraca komunikat o braku konfiguracji. Rejestracja i logowanie działają.' },
    { label: 'Adres aplikacji', key: 'APP_URL', ok: Boolean(c.appUrl), note: `Adres używany w linkach płatności i mailach: ${c.appUrl}. Ustaw go na publiczny adres HTTPS w produkcji.` },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Konfiguracja i treści</h1>
          <p>Status kluczy po stronie serwera oraz dane firmy i treści redakcyjne. Wartości kluczy nigdy nie są wyświetlane w panelu ani przesyłane do przeglądarki.</p>
        </div>
      </div>
      <Flash msg={sp.msg} blad={sp.blad} />

      <div className="panel-grid-2 items-start">
        <div className="grid gap-5">
          <section className="panel-card">
            <div className="panel-card-head"><h2 className="flex items-center gap-2"><ShieldCheck size={17} /> Klucze i zmienne środowiskowe</h2><span className="badge badge-gray">tylko serwer</span></div>
            <div className="panel-card-body">
              {envRows.map((r) => (
                <div key={r.key} className="config-row">
                  <div className="min-w-0">
                    <b className="flex flex-wrap items-center gap-2 text-sm">{r.label} <code>{r.key}</code></b>
                    <p className="text-xs mt-1 mb-0" style={{ color: 'var(--muted)', lineHeight: 1.6 }}>{r.note}</p>
                  </div>
                  {r.ok ? <span className="badge badge-green"><CheckCircle2 size={12} /> skonfigurowane</span> : <span className="badge badge-amber"><CircleAlert size={12} /> brak</span>}
                </div>
              ))}
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-head"><h2>Jak skonfigurować klucze (instrukcja)</h2></div>
            <div className="panel-card-body text-sm" style={{ color: '#33475b', lineHeight: 1.75 }}>
              <ol className="m-0 pl-5 grid gap-2 list-decimal">
                <li>Skopiuj <code>.env.example</code> do <code>.env.local</code> na serwerze (pliku nie commituj do repozytorium).</li>
                <li><b>AI:</b> ustaw <code>OPENAI_API_KEY</code>, opcjonalnie <code>OPENAI_MODEL</code> (domyślnie <code>gpt-4.1-mini</code>) i <code>OPENAI_BASE_URL</code> dla dostawcy zgodnego z OpenAI.</li>
                <li><b>Stripe:</b> dodaj <code>STRIPE_SECRET_KEY</code> oraz <code>STRIPE_WEBHOOK_SECRET</code>. W panelu Stripe utwórz webhook na <code>{c.appUrl}/api/payments/webhook</code> i wybierz zdarzenia: <code>checkout.session.completed</code>, <code>checkout.session.async_payment_succeeded</code>, <code>checkout.session.async_payment_failed</code>, <code>checkout.session.expired</code>.</li>
                <li><b>E-mail (reset hasła):</b> dodaj <code>RESEND_API_KEY</code> i zweryfikowany adres nadawcy <code>EMAIL_FROM</code>.</li>
                <li><b>Bezpieczeństwo:</b> ustaw losowe <code>AUTH_SECRET</code> i <code>DATA_ENCRYPTION_KEY</code> (min. 32 znaki). Zmiana <code>DATA_ENCRYPTION_KEY</code> po zapisaniu danych uniemożliwi ich odszyfrowanie.</li>
                <li><b>Administrator:</b> <code>ADMIN_EMAIL</code> i <code>ADMIN_PASSWORD</code> tworzą konto admina przy starcie. Po pierwszym uruchomieniu zmień hasło i usuń <code>ADMIN_PASSWORD</code> z otoczenia, jeśli konto już istnieje.</li>
                <li>Ustaw <code>APP_URL</code> na produkcyjny adres HTTPS i zrestartuj aplikację. Status kluczy sprawdzisz na tej stronie.</li>
              </ol>
              <div className="alert alert-neutral mt-4"><ShieldCheck size={17} /><span>Nie udostępniaj kluczy API w czacie, e-mailach ani kodzie frontendowym. Dokumenty premium odblokowują się wyłącznie po potwierdzeniu płatności przez operatora.</span></div>
            </div>
          </section>
        </div>

        <aside className="panel-card">
          <div className="panel-card-head"><h2>Dane firmy i treści strony</h2></div>
          <div className="panel-card-body">
            <form action={adminSaveSettings} className="admin-form">
              <div className="admin-form-row">
                <div className="field"><label className="label" htmlFor="set-company">Nazwa firmy / operatora</label><input id="set-company" name="company_name" className="input" defaultValue={s.company_name} maxLength={200} /></div>
                <div className="field"><label className="label" htmlFor="set-nip">NIP</label><input id="set-nip" name="company_nip" className="input" defaultValue={s.company_nip} maxLength={40} /></div>
              </div>
              <div className="field"><label className="label" htmlFor="set-address">Adres firmy</label><input id="set-address" name="company_address" className="input" defaultValue={s.company_address} maxLength={300} /></div>
              <div className="divider" />
              <div className="field"><label className="label" htmlFor="set-bank-owner">Dane do przelewów — odbiorca (imię i nazwisko lub nazwa)</label><input id="set-bank-owner" name="bank_owner" className="input" defaultValue={s.bank_owner} maxLength={200} placeholder="np. Jan Kowalski" /></div>
              <div className="field"><label className="label" htmlFor="set-bank-account">Dane do przelewów — numer konta (IBAN)</label><input id="set-bank-account" name="bank_account" className="input" defaultValue={s.bank_account} maxLength={60} placeholder="PL00 0000 0000 0000 0000 0000 0000" /></div>
              <div className="field"><label className="label" htmlFor="set-blik-phone">BLIK na telefon — numer telefonu (opcjonalnie)</label><input id="set-blik-phone" name="blik_phone" className="input" defaultValue={s.blik_phone} maxLength={20} placeholder="np. 600 700 800" /></div>
              <p className="hint">Te dane pokazują się klientowi przy płatności przelewem (gdy Stripe nie jest skonfigurowany). Wystarczy zwykłe konto osobiste — bez firmy i bez umów z operatorami płatności. Wpłatę potwierdzasz w zakładce „Płatności”.</p>
              <div className="divider" />
              <div className="admin-form-row">
                <div className="field"><label className="label" htmlFor="set-email">E-mail kontaktowy</label><input id="set-email" name="contact_email" type="email" className="input" defaultValue={s.contact_email} maxLength={200} /></div>
                <div className="field"><label className="label" htmlFor="set-phone">Telefon kontaktowy</label><input id="set-phone" name="contact_phone" className="input" defaultValue={s.contact_phone} maxLength={60} /></div>
              </div>
              <div className="divider" />
              <div className="field"><label className="label" htmlFor="set-badge">Nagłówek hero — mała etykieta</label><input id="set-badge" name="hero_badge" className="input" defaultValue={s.hero_badge} maxLength={200} /></div>
              <div className="field"><label className="label" htmlFor="set-title">Nagłówek hero — tytuł (linie nowej linii)</label><textarea id="set-title" name="hero_title" className="textarea" style={{ minHeight: 90 }} defaultValue={s.hero_title} maxLength={400} /></div>
              <div className="field"><label className="label" htmlFor="set-sub">Nagłówek hero — opis</label><textarea id="set-sub" name="hero_subtitle" className="textarea" style={{ minHeight: 80 }} defaultValue={s.hero_subtitle} maxLength={800} /></div>
              <div className="field"><label className="label" htmlFor="set-footer">Stopka — nota prawna</label><textarea id="set-footer" name="footer_note" className="textarea" style={{ minHeight: 70 }} defaultValue={s.footer_note} maxLength={600} /></div>
              <div className="field"><label className="label" htmlFor="set-ai">Zastrzeżenie AI</label><textarea id="set-ai" name="ai_disclaimer" className="textarea" style={{ minHeight: 90 }} defaultValue={s.ai_disclaimer} maxLength={1200} /></div>
              <button type="submit" className="btn btn-primary btn-sm btn-block"><Save size={15} /> Zapisz ustawienia</button>
            </form>
            <p className="hint">Zmiany treści hero i stopki pojawią się na stronie głównej po odświeżeniu. Nie usuwaj z zastrzeżeń informacji, że aplikacja nie jest kancelarią prawną i nie gwarantuje wyniku sprawy.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
