'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ExternalLink, Info, LoaderCircle, Send, ShieldCheck, Sparkles, TriangleAlert, UserRound } from 'lucide-react';
import type { Category } from '@/lib/db';
import { legalEntries, LEGAL_VERIFIED_AT } from '@/lib/legal';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  legalBasisIds?: string[];
  followUps?: string[];
  consultLawyer?: boolean;
  mode?: 'ai' | 'template';
  error?: boolean;
}

const SUGGESTIONS = [
  'Kupiłem wadliwy telefon 3 miesiące temu. Sklep odsyła mnie do producenta. Co mogę zrobić?',
  'Chcę zwrócić rzecz kupioną przez internet. Ile mam czasu i jak to zrobić?',
  'Firma remontowa źle wykonała łazienkę i nie chce poprawić. Jakie mam prawa?',
  'Bank odrzucił reklamę nieautoryzowanej transakcji. Co dalej?',
];

export default function AssistantChat({ categories, aiConfigured, initialCategory = '' }: { categories: Category[]; aiConfigured: boolean; initialCategory?: string }) {
  const validInitial = categories.some((c) => c.slug === initialCategory) ? initialCategory : '';
  const [categorySlug, setCategorySlug] = useState(validInitial);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => [
    {
      role: 'assistant',
      content: aiConfigured
        ? 'Dzień dobry! Jestem asystentem praw konsumenta. Opisz swoją sytuację swoimi słowami — wyjaśnię, jakie masz prawa, wskażę możliwe podstawy prawne i podpowiem, co możesz zrobić dalej. Nie wymyślam przepisów ani terminów: korzystam z zamkniętej, zweryfikowanej bazy.'
        : 'Asystent AI nie jest jeszcze skonfigurowany na tym serwerze (brakuje klucza OPENAI_API_KEY). Nadal możesz wybrać kategorię sprawy po prawej stronie i zobaczyć zweryfikowane podstawy prawne oraz skorzystać z bezpłatnej analizy w generatorze. Pełna rozmowa z AI włączy się po konfiguracji klucza przez administratora.',
      mode: aiConfigured ? 'ai' : 'template',
    },
  ]);
  const logRef = useRef<HTMLDivElement>(null);
  const category = useMemo(() => categories.find((c) => c.slug === categorySlug) || null, [categories, categorySlug]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 5 || loading) return;
    setInput('');
    const history = messages
      .filter((m) => !m.error)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setLoading(true);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, categorySlug, history }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        assistant?: { answer: string; legalBasisIds: string[]; consultLawyer: boolean; followUpQuestions: string[]; mode: 'ai' | 'template' };
      };
      if (!res.ok || !data.assistant) {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.error || 'Nie udało się uzyskać odpowiedzi. Spróbuj ponownie za chwilę.', error: true }]);
        return;
      }
      const a = data.assistant;
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: a.answer, legalBasisIds: a.legalBasisIds, followUps: a.followUpQuestions, consultLawyer: a.consultLawyer, mode: a.mode },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.', error: true }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="assistant-shell">
      <div className="chat-panel">
        <div className="chat-head">
          <span className="avatar"><Sparkles size={18} /></span>
          <div className="flex-1">
            <b>Asystent praw konsumenta</b>
            <small>{category ? `Kontekst: ${category.name}` : 'Wybierz kategorię po prawej, aby zawęzić odpowiedzi'} · {aiConfigured ? 'AI aktywne' : 'tryb podstawowy'}</small>
          </div>
          <span className={`badge ${aiConfigured ? 'badge-green' : 'badge-amber'}`}>{aiConfigured ? 'AI' : 'Wymaga konfiguracji AI'}</span>
        </div>

        <div className="chat-log" ref={logRef} aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={`chat-msg ${m.role}`}>
              <span className="mini-avatar">{m.role === 'assistant' ? <Sparkles size={15} /> : <UserRound size={15} />}</span>
              <div className="bubble" style={m.error ? { borderColor: '#f4c9c4', background: '#fef1ef', color: '#8f1d14' } : undefined}>
                {m.content}
                {m.role === 'assistant' && m.mode === 'template' && !m.error && i > 0 && (
                  <div className="mt-3"><span className="badge badge-amber">Tryb podstawowy — bez AI</span></div>
                )}
                {m.role === 'assistant' && m.consultLawyer && (
                  <div className="alert alert-warn mt-3 !py-2.5 !px-3 !text-[.82rem]"><TriangleAlert size={15} /><span>Ta sprawa może wymagać konsultacji z prawnikiem, rzecznikiem konsumentów lub Rzecznikiem Finansowym.</span></div>
                )}
                {m.role === 'assistant' && (m.legalBasisIds?.length || 0) > 0 && (
                  <div className="sources">
                    {legalEntries(m.legalBasisIds || []).map((b) => (
                      <a key={b.id} href={b.sourceUrl} target="_blank" rel="noopener noreferrer" title={`${b.act}, ${b.citation}`} className="inline-flex items-center gap-1">
                        {b.title} <ExternalLink size={10} />
                      </a>
                    ))}
                  </div>
                )}
                {m.role === 'assistant' && m.followUps && m.followUps.length > 0 && (
                  <div className="followups">
                    <div className="font-bold mb-1">Warto doprecyzować:</div>
                    {m.followUps.map((q, qi) => <div key={qi}>• {q}</div>)}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="chat-msg bot">
              <span className="mini-avatar"><Sparkles size={15} /></span>
              <div className="bubble"><span className="typing-dots" aria-label="Asystent pisze"><i /><i /><i /></span></div>
            </div>
          )}
        </div>

        {messages.length <= 1 && (
          <div className="chat-chips">
            {SUGGESTIONS.map((s) => <button key={s} type="button" className="chat-chip" onClick={() => void send(s)}>{s}</button>)}
          </div>
        )}

        <form className="chat-form" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
          <label htmlFor="assistant-input" className="sr-only">Twoje pytanie</label>
          <textarea
            id="assistant-input"
            className="textarea"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(input); } }}
            placeholder="Opisz swoją sytuację, np. „Kupiłem pralkę, która przecieka po tygodniu...”"
            maxLength={2500}
          />
          <button type="submit" className="btn btn-primary" disabled={loading || input.trim().length < 5} aria-label="Wyślij wiadomość">
            {loading ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={17} />}
            <span className="hidden sm:inline">Wyślij</span>
          </button>
        </form>
      </div>

      <aside className="side-stack">
        <div className="side-card">
          <h3><ShieldCheck size={16} className="text-[color:var(--green-dark)]" /> Dostosuj odpowiedź</h3>
          <label className="label" htmlFor="assistant-category">Kategoria sprawy</label>
          <select id="assistant-category" className="select" value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)}>
            <option value="">Nie wiem / sprawa ogólna</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          <p className="mt-3">Wybór kategorii pozwala asystentowi korzystać z właściwych przepisów i nie wyznaczać terminów, których nie da się ustalić.</p>
        </div>

        {category && (
          <div className="side-card">
            <h3><Sparkles size={16} className="text-[color:var(--green-dark)]" /> Zweryfikowane podstawy</h3>
            <div className="grid gap-2">
              {legalEntries(legalBasesFor(category.slug)).map((b) => (
                <div key={b.id} className="legal-mini">
                  <b>{b.title}</b>
                  <span>{b.act}, {b.citation}</span>
                  <a href={b.sourceUrl} target="_blank" rel="noopener noreferrer">Sprawdź źródło <ExternalLink size={12} /></a>
                </div>
              ))}
            </div>
            <Link href={`/generator?kategoria=${category.slug}`} className="btn btn-primary btn-sm btn-block mt-4">Przygotuj pismo <ArrowRight size={15} /></Link>
          </div>
        )}

        {!category && (
          <div className="side-card">
            <h3><Info size={16} className="text-[color:var(--green-dark)]" /> Od czego zacząć?</h3>
            <p>Opisz: co kupiłeś, kiedy, gdzie, co jest nie tak i czego oczekujesz. Jeśli nie wiesz, jaka to kategoria — nie szkodzi, asystent pomoże ją ustalić.</p>
            <Link href="/generator" className="btn btn-primary btn-sm btn-block mt-4">Przejdź do generatora <ArrowRight size={15} /></Link>
          </div>
        )}

        <div className="side-card">
          <h3><TriangleAlert size={16} className="text-[color:var(--amber)]" /> Ograniczenia asystenta</h3>
          <p>Asystent nie jest prawnikiem i nie zastępuje porady prawnej. Nie gwarantuje wyniku sprawy. Korzysta wyłącznie z zamkniętej bazy wiedzy (stan na {LEGAL_VERIFIED_AT}) i wyraźnie sygnalizuje, gdy potrzebna jest konsultacja specjalisty.</p>
          <Link href="/informacja-o-ai" className="link text-xs inline-block mt-2">Pełna informacja o ograniczeniach AI</Link>
        </div>
      </aside>
    </div>
  );
}

function legalBasesFor(slug: string): string[] {
  if (slug === 'zakupy-online') return ['goods_nonconformity', 'withdrawal'];
  if (slug === 'uszkodzona-przesylka') return ['goods_nonconformity', 'carrier'];
  if (slug === 'remont') return ['services_warranty', 'complaint_14_days'];
  if (slug === 'telekomunikacja') return ['telecom'];
  if (slug === 'wakacje') return ['travel'];
  if (slug === 'finanse') return ['financial'];
  if (slug === 'inny') return ['complaint_14_days', 'goods_nonconformity', 'withdrawal'];
  if (['telefon', 'komputer', 'agd', 'samochod', 'obuwie-odziez'].includes(slug)) return ['goods_nonconformity'];
  return ['complaint_14_days'];
}
