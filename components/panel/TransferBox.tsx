'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface Props {
  owner: string;
  account: string;
  amountLabel: string;
  title: string;
}

export default function TransferBox({ owner, account, amountLabel, title }: Props) {
  const [copied, setCopied] = useState<string | null>(null);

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
          <li>Zaloguj się do swojej bankowości i zrób zwykły przelew na powyższy numer konta.</li>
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
