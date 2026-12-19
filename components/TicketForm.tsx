'use client';

import { useState } from 'react';
import { CheckCircle2, CircleAlert, LoaderCircle, Send } from 'lucide-react';
import { SEVERITY_OPTIONS } from '@/lib/constants';

export default function TicketForm({
  kind,
  defaultName = '',
  defaultEmail = '',
  defaultPageUrl = '',
}: {
  kind: 'contact' | 'bug';
  defaultName?: string;
  defaultEmail?: string;
  defaultPageUrl?: string;
}) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [pageUrl, setPageUrl] = useState(defaultPageUrl);
  const [severity, setSeverity] = useState('normal');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (subject.trim().length < 3) return setError('Podaj temat (co najmniej 3 znaki).');
    if (message.trim().length < 10) return setError('Opisz sprawę w co najmniej 10 znakach.');
    if (!consent) return setError('Potwierdź, że zapoznałeś się z polityką prywatności.');
    setLoading(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          type: kind,
          subject,
          message,
          pageUrl: kind === 'bug' ? pageUrl : '',
          severity: kind === 'bug' ? severity : undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Nie udało się wysłać wiadomości. Spróbuj ponownie.');
        return;
      }
      setSent(true);
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="card card-pad text-center">
        <CheckCircle2 size={36} className="mx-auto mb-3 text-[color:var(--green-dark)]" />
        <h3 className="text-xl font-extrabold mb-2">{kind === 'bug' ? 'Zgłoszenie przyjęte' : 'Wiadomość wysłana'}</h3>
        <p className="text-sm mb-0" style={{ color: 'var(--muted)', lineHeight: 1.7 }}>
          Dziękujemy! Twoje zgłoszenie zapisało się w panelu administratora. {kind === 'bug' ? 'Postaramy się jak najszybciej usunąć błąd.' : 'Odpowiemy na podany adres e-mail.'}
        </p>
      </div>
    );
  }

  return (
    <form className="card card-pad" onSubmit={(e) => void submit(e)} noValidate>
      {error && <div className="alert alert-error mb-4" role="alert"><CircleAlert size={18} /><span>{error}</span></div>}
      <div className="form-grid">
        <div className="field">
          <label className="label" htmlFor="ticket-name">Imię i nazwisko <span className="req">*</span></label>
          <input id="ticket-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </div>
        <div className="field">
          <label className="label" htmlFor="ticket-email">Adres e-mail <span className="req">*</span></label>
          <input id="ticket-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="twoj@email.pl" required />
        </div>
        {kind === 'bug' && (
          <>
            <div className="field">
              <label className="label" htmlFor="ticket-page">Adres strony, na której wystąpił błąd</label>
              <input id="ticket-page" className="input" value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} placeholder="np. /generator" />
            </div>
            <div className="field">
              <label className="label" htmlFor="ticket-severity">Waga problemu</label>
              <select id="ticket-severity" className="select" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                {SEVERITY_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </>
        )}
        <div className="field span-2">
          <label className="label" htmlFor="ticket-subject">Temat <span className="req">*</span></label>
          <input id="ticket-subject" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={kind === 'bug' ? 'np. Generator nie zapisuje szkicu na telefonie' : 'np. Pytanie o pakiet PRO'} maxLength={160} required />
        </div>
        <div className="field span-2">
          <label className="label" htmlFor="ticket-message">{kind === 'bug' ? 'Opis błędu i kroków do jego odtworzenia' : 'Treść wiadomości'} <span className="req">*</span></label>
          <textarea id="ticket-message" className="textarea" rows={6} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={kind === 'bug' ? 'Co robiłeś, co się stało i czego się spodziewałeś? Jeśli możesz, podaj przeglądarkę i urządzenie.' : 'Opisz, w czym możemy pomóc.'} maxLength={4000} required />
          <div className="hint">{message.length}/4000</div>
        </div>
        <label className="field span-2 flex items-start gap-2.5 text-sm cursor-pointer" style={{ color: 'var(--muted)' }}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
          <span>Zapoznałem/am się z <a href="/polityka-prywatnosci" className="link" target="_blank" rel="noopener noreferrer">polityką prywatności</a> i zgadzam się na przetwarzanie moich danych w celu odpowiedzi na zgłoszenie. <span className="req">*</span></span>
        </label>
      </div>
      <div className="mt-5">
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? <><LoaderCircle size={17} className="animate-spin" /> Wysyłanie…</> : <><Send size={16} /> {kind === 'bug' ? 'Zgłoś błąd' : 'Wyślij wiadomość'}</>}
        </button>
      </div>
      <p className="hint mt-3">Nie przesyłaj w formularzu numerów kart, haseł ani innych danych wrażliwych. Do sprawy możesz załączyć dokumenty dopiero po zalogowaniu w panelu.</p>
    </form>
  );
}
