'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface Props {
  owner: string;
  account: string;
  blikAvailable?: boolean;
  amountLabel: string;
  title: string;
}

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 9) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  return raw.trim();
}

export default function TransferBox({ owner, account, blikAvailable = false, amountLabel, title }: Props) {
  const [copied, setCopied] = useState<string | null>(null);
  const [blikPhone, setBlikPhone] = useState<string | null>(null);
  const [blikLoading, setBlikLoading] = useState(false);
  const [blikError, setBlikError] = useState<string | null>(null);
  const showBlik = blikPhone !== null;
  const blikDigits = (blikPhone || '').replace(/\D/g, '');
  const blikFormatted = blikPhone ? formatPhone(blikPhone) : '';

  async function revealBlik() {
    setBlikLoading(true);
    setBlikError(null);
    try {
      const res = await fetch('/api/blik-phone', { cache: 'no-store' });
      const data = (await res.json()) as { ok?: boolean; phone?: string; error?: string };
      if (res.ok && data.phone) {
        setBlikPhone(data.phone);
      } else {
        setBlikError(data.error || 'Nie udało się pobrać numeru. Odśwież stronę i spróbuj ponownie.');
      }
    } catch {
      setBlikError('Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.');
    } finally {
      setBlikLoading(false);
    }
  }

  async function copy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="panel-card">
      <div className="panel-card-head">
        <h2>Dane do przelewu</h2>
        <span className="badge badge-amber">Oczekuje na wpłatę</span>
      </div>
      <div className="panel-card-body">
        <div className="grid gap-3">
          <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--paper)' }}>
            <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Odbiorca</div>
            <div className="flex items-center justify-between gap-3">
              <b className="text-base break-words">{owner}</b>
              <button type="button" className="btn btn-outline btn-sm shrink-0" onClick={() => void copy('owner', owner)}>
                {copied === 'owner' ? <Check size={14} /> : <Copy size={14} />} {copied === 'owner' ? 'Skopiowano' : 'Kopiuj'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--paper)' }}>
            <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Numer konta</div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <b className="text-base break-all font-mono">{account}</b>
              <button type="button" className="btn btn-primary btn-sm shrink-0" onClick={() => void copy('account', account)}>
                {copied === 'account' ? <Check size={14} /> : <Copy size={14} />} {copied === 'account' ? 'Skopiowano' : 'Kopiuj numer'}
              </button>
            </div>
          </div>

          {blikAvailable && (
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--paper)' }}>
              <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>BLIK na telefon</div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                {showBlik ? (
                  <b className="text-base font-mono tracking-wide">{blikFormatted}</b>
                ) : (
                  <b className="text-base font-mono tracking-widest" aria-label="Numer ukryty">••• ••• •••</b>
                )}
                {showBlik ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" className="btn btn-primary btn-sm shrink-0" onClick={() => void copy('blik', blikDigits)}>
                      {copied === 'blik' ? <Check size={14} /> : <Copy size={14} />} {copied === 'blik' ? 'Skopiowano' : 'Kopiuj numer'}
                    </button>
                    <button type="button" className="btn btn-outline btn-sm shrink-0" onClick={() => { setBlikPhone(null); setBlikError(null); }}>Ukryj</button>
                  </div>
                ) : (
                  <button type="button" className="btn btn-outline btn-sm shrink-0" onClick={() => void revealBlik()} disabled={blikLoading}>
                    {blikLoading ? 'Pobieram…' : 'Pokaż numer'}
                  </button>
                )}
              </div>
              {blikError && <p className="mt-2 mb-0 text-xs" role="alert" style={{ color: '#b42318' }}>{blikError}</p>}
              <p className="mt-2 mb-0 text-xs" style={{ color: 'var(--muted)', lineHeight: 1.6 }}>
                Szybka wpłata z aplikacji bankowej: wybierz „BLIK na telefon”, wpisz {showBlik ? 'powyższy numer' : 'numer (kliknij „Pokaż numer”)'}, kwotę <b>{amountLabel}</b> i tytuł <b className="font-mono">{title}</b>. Prowizji nie pobieramy.
              </p>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--paper)' }}>
              <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Kwota</div>
              <div className="flex items-center justify-between gap-2">
                <b className="text-lg">{amountLabel}</b>
                <button type="button" className="btn btn-outline btn-sm shrink-0" onClick={() => void copy('amount', amountLabel.replace(/\s/g, '').replace(',', '.'))}>
                  {copied === 'amount' ? <Check size={14} /> : <Copy size={14} />} {copied === 'amount' ? 'Skopiowano' : 'Kopiuj'}
                </button>
              </div>
            </div>
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--paper)' }}>
              <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Tytuł przelewu (ważne!)</div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="text-base font-mono break-all">{title}</b>
                <button type="button" className="btn btn-primary btn-sm shrink-0" onClick={() => void copy('title', title)}>
                  {copied === 'title' ? <Check size={14} /> : <Copy size={14} />} {copied === 'title' ? 'Skopiowano' : 'Kopiuj tytuł'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <ol className="mt-5 mb-0 pl-5 grid gap-2 text-sm list-decimal" style={{ lineHeight: 1.65 }}>
          <li>Zaloguj się do swojej bankowości i zrób zwykły przelew na powyższy numer konta{blikAvailable ? ' albo wyślij BLIK-iem na telefon (numer po kliknięciu „Pokaż numer”)' : ''}.</li>
          <li>Wpisz dokładnie kwotę <b>{amountLabel}</b> i tytuł <b className="font-mono">{title}</b> — po tytule rozpoznamy Twoją wpłatę.</li>
          <li>Po zaksięgowaniu wpłaty administrator potwierdzi ją w panelu. Pakiet aktywuje się wtedy automatycznie.</li>
          <li>Nie musisz nic więcej klikać. Status sprawdzisz w zakładce „Płatności i pakiety”.</li>
        </ol>

        <p className="mt-4 mb-0 text-xs" style={{ color: 'var(--muted)', lineHeight: 1.6 }}>
          Przelew zwykły jest darmowy lub kosztuje tyle, ile Twój bank pobiera za przelew. Nie pobieramy żadnej prowizji. Jeśli pomyliłeś tytuł lub kwotę, napisz przez formularz kontaktowy i podaj numer zamówienia.
        </p>
      </div>
    </div>
  );
}
