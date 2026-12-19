'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CircleAlert, CircleCheck, Eye, EyeOff, LoaderCircle } from 'lucide-react';

function safeNext(next?: string): string {
  if (!next) return '';
  return next.startsWith('/') && !next.startsWith('//') ? next : '';
}

function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
  name,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  name: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-wrap">
      <input
        className="input"
        type={show ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
      />
      <button type="button" className="pw-toggle" onClick={() => setShow((v) => !v)} aria-label={show ? 'Ukryj hasło' : 'Pokaż hasło'}>
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="alert alert-error mb-4" role="alert">
      <CircleAlert size={17} /> <span>{message}</span>
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const nextUrl = safeNext(next);
  const registerHref = `/rejestracja${nextUrl ? `?next=${encodeURIComponent(nextUrl)}` : ''}`;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; redirect?: string };
      if (!res.ok) {
        setError(data.error || 'Nie udało się zalogować.');
        return;
      }
      router.push(nextUrl || data.redirect || '/panel');
      router.refresh();
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-card animate-rise">
      <h1>Zaloguj się</h1>
      <p className="lead">Wróć do swoich spraw, dokumentów i przypomnień.</p>
      <ErrorBox message={error} />
      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label className="label" htmlFor="login-email">Adres e-mail</label>
          <input id="login-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="twoj@email.pl" autoComplete="email" required />
        </div>
        <div className="field">
          <div className="flex items-center justify-between mb-1.5">
            <label className="label !mb-0" htmlFor="login-password">Hasło</label>
            <Link href="/nie-pamietam-hasla" className="text-xs font-bold text-[color:var(--green-dark)]">Nie pamiętasz hasła?</Link>
          </div>
          <PasswordInput name="password" value={password} onChange={setPassword} placeholder="Twoje hasło" autoComplete="current-password" />
        </div>
        <button type="submit" className="btn btn-primary btn-block btn-lg mt-2" disabled={loading}>
          {loading ? <><LoaderCircle size={18} className="animate-spin" /> Logowanie…</> : <>Zaloguj się <ArrowRight size={17} /></>}
        </button>
      </form>
      <div className="auth-foot">
        Nie masz jeszcze konta? <Link href={registerHref} className="link">Zarejestruj się bezpłatnie</Link>
      </div>
    </div>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accept, setAccept] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const nextUrl = safeNext(next);
  const loginHref = `/logowanie${nextUrl ? `?next=${encodeURIComponent(nextUrl)}` : ''}`;

  const rules = [
    { ok: password.length >= 10, label: 'co najmniej 10 znaków' },
    { ok: /[a-ząćęłńóśźż]/.test(password) && /[A-ZĄĆĘŁŃÓŚŹŻ]/.test(password), label: 'mała i wielka litera' },
    { ok: /[0-9]/.test(password), label: 'co najmniej jedna cyfra' },
  ];

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!accept) {
      setError('Zaakceptuj regulamin i politykę prywatności, aby założyć konto.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, accept: true }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; redirect?: string };
      if (!res.ok) {
        setError(data.error || 'Nie udało się utworzyć konta.');
        return;
      }
      router.push(nextUrl || data.redirect || '/panel');
      router.refresh();
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-card animate-rise">
      <h1>Załóż konto</h1>
      <p className="lead">Bezpłatnie sprawdzisz swoje prawa i zapiszesz sprawy. Za pismo zapłacisz dopiero, gdy będziesz gotowy.</p>
      <ErrorBox message={error} />
      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label className="label" htmlFor="reg-name">Imię i nazwisko</label>
          <input id="reg-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="np. Anna Kowalska" autoComplete="name" required />
        </div>
        <div className="field">
          <label className="label" htmlFor="reg-email">Adres e-mail</label>
          <input id="reg-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="twoj@email.pl" autoComplete="email" required />
        </div>
        <div className="field">
          <label className="label" htmlFor="reg-password">Hasło</label>
          <PasswordInput name="password" value={password} onChange={setPassword} placeholder="Utwórz bezpieczne hasło" autoComplete="new-password" />
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
            {rules.map((r) => (
              <span key={r.label} className={`inline-flex items-center gap-1.5 text-xs ${r.ok ? 'text-[color:var(--green-dark)] font-bold' : 'text-[color:var(--muted-2)]'}`}>
                {r.ok ? <CircleCheck size={13} /> : <span className="inline-block w-3 h-3 rounded-full border border-current" />}
                {r.label}
              </span>
            ))}
          </div>
        </div>
        <label className="check-row mb-5">
          <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
          <span>
            Akceptuję <Link href="/regulamin" className="link" target="_blank">regulamin</Link> i <Link href="/polityka-prywatnosci" className="link" target="_blank">politykę prywatności</Link>. Rozumiem, że Reklamator AI wspiera w przygotowaniu pisma i nie gwarantuje wyniku sprawy.
          </span>
        </label>
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          {loading ? <><LoaderCircle size={18} className="animate-spin" /> Tworzę konto…</> : <>Utwórz bezpłatne konto <ArrowRight size={17} /></>}
        </button>
      </form>
      <div className="auth-foot">
        Masz już konto? <Link href={loginHref} className="link">Zaloguj się</Link>
      </div>
    </div>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'Nie udało się wysłać wiadomości.');
        return;
      }
      setSuccess(data.message || 'Sprawdź skrzynkę e-mail.');
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-card animate-rise">
      <h1>Reset hasła</h1>
      <p className="lead">Podaj adres e-mail przypisany do konta. Wyślemy link do ustawienia nowego hasła (ważny 60 minut).</p>
      <ErrorBox message={error} />
      {success && (
        <div className="alert alert-success mb-4" role="status">
          <CircleCheck size={17} /> <span>{success}</span>
        </div>
      )}
      <form onSubmit={onSubmit}>
        <div className="field">
          <label className="label" htmlFor="forgot-email">Adres e-mail</label>
          <input id="forgot-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="twoj@email.pl" autoComplete="email" required />
        </div>
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          {loading ? <><LoaderCircle size={18} className="animate-spin" /> Wysyłanie…</> : 'Wyślij link do resetu'}
        </button>
      </form>
      <div className="auth-foot">
        Pamiętasz hasło? <Link href="/logowanie" className="link">Wróć do logowania</Link>
      </div>
    </div>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('Hasła nie są takie same.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Nie udało się ustawić nowego hasła.');
        return;
      }
      setSuccess(true);
      window.setTimeout(() => router.push('/logowanie'), 1600);
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="auth-card">
        <h1>Nieprawidłowy link</h1>
        <p className="lead">Brakuje tokenu resetowania hasła. Poproś o nowy link.</p>
        <Link href="/nie-pamietam-hasla" className="btn btn-primary btn-block">Poproś o nowy link</Link>
      </div>
    );
  }

  return (
    <div className="auth-card animate-rise">
      <h1>Ustaw nowe hasło</h1>
      <p className="lead">Wpisz nowe hasło (min. 10 znaków, mała i wielka litera, cyfra). Po zmianie zaloguj się ponownie.</p>
      <ErrorBox message={error} />
      {success ? (
        <div className="alert alert-success" role="status">
          <CircleCheck size={17} /> <span>Hasło zostało zmienione. Za chwilę przeniesiemy Cię do logowania…</span>
        </div>
      ) : (
        <form onSubmit={onSubmit}>
          <div className="field">
            <label className="label" htmlFor="reset-password">Nowe hasło</label>
            <PasswordInput name="new-password" value={password} onChange={setPassword} placeholder="Nowe hasło" autoComplete="new-password" />
          </div>
          <div className="field">
            <label className="label" htmlFor="reset-confirm">Powtórz nowe hasło</label>
            <PasswordInput name="confirm-password" value={confirm} onChange={setConfirm} placeholder="Powtórz hasło" autoComplete="new-password" />
          </div>
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? <><LoaderCircle size={18} className="animate-spin" /> Zapisywanie…</> : 'Zapisz nowe hasło'}
          </button>
        </form>
      )}
      <div className="auth-foot"><Link href="/logowanie" className="link">Przejdź do logowania</Link></div>
    </div>
  );
}
