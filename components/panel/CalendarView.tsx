'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus, Trash2 } from 'lucide-react';
import { formatDatePl, formatShortDate } from '@/lib/format';

export interface CalendarDoc {
  id: string;
  title: string;
  status: string;
  submittedAt: string | null;
  responseDueAt: string | null;
}

export interface CalendarReminder {
  id: string;
  documentId: string | null;
  docTitle: string | null;
  title: string;
  note: string;
  remindAt: string;
  done: boolean;
}

const DOW = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Ndz'];

function ymd(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function CalendarView({
  docs,
  initialReminders,
}: {
  docs: CalendarDoc[];
  initialReminders: CalendarReminder[];
}) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [reminders, setReminders] = useState(initialReminders);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');
  const [docId, setDocId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [monthMsg, setMonthMsg] = useState<string | null>(null);

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      return { date: d, key: ymd(d), out: d.getMonth() !== cursor.getMonth() };
    });
  }, [cursor]);

  const events = useMemo(() => {
    const map: Record<string, { type: 'due' | 'rem'; label: string; id: string; done?: boolean; href?: string; overdue?: boolean }[]> = {};
    const push = (day: string, ev: { type: 'due' | 'rem'; label: string; id: string; done?: boolean; href?: string; overdue?: boolean }) => {
      if (!map[day]) map[day] = [];
      map[day].push(ev);
    };
    for (const d of docs) {
      if (!d.responseDueAt) continue;
      push(ymd(new Date(d.responseDueAt)), { type: 'due', label: `Termin: ${d.title}`, id: d.id, href: `/panel/dokumenty/${d.id}`, overdue: new Date(d.responseDueAt).getTime() < Date.now() && d.status !== 'closed' });
    }
    for (const r of reminders) {
      push(ymd(new Date(r.remindAt)), { type: 'rem', label: r.title, id: r.id, done: r.done, href: r.documentId ? `/panel/dokumenty/${r.documentId}` : undefined });
    }
    return map;
  }, [docs, reminders]);

  const monthLabel = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric' }).format(cursor);
  const upcoming = useMemo(
    () => [...reminders].sort((a, b) => Number(a.done) - Number(b.done) || a.remindAt.localeCompare(b.remindAt)),
    [reminders],
  );
  const dueDocs = useMemo(
    () => docs.filter((d) => d.responseDueAt).sort((a, b) => String(a.responseDueAt).localeCompare(String(b.responseDueAt))),
    [docs],
  );

  function shift(delta: number) {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
  }

  async function addReminder(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMonthMsg(null);
    if (title.trim().length < 2) return setError('Podaj tytuł przypomnienia (co najmniej 2 znaki).');
    if (!date) return setError('Wybierz datę przypomnienia.');
    setSaving(true);
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, note, remindAt: date, documentId: docId }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; reminder?: { id: string; documentId: string | null; title: string; note: string; remindAt: string; done: boolean } };
      if (!res.ok || !data.reminder) {
        setError(data.error || 'Nie udało się dodać przypomnienia.');
        return;
      }
      const r = data.reminder;
      const linked = docs.find((d) => d.id === r.documentId);
      setReminders((prev) => [...prev, { ...r, docTitle: linked?.title || null }]);
      setTitle('');
      setNote('');
      setDate('');
      setDocId('');
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleReminder(id: string, done: boolean) {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, done } : r)));
    try {
      const res = await fetch(`/api/reminders/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ done }) });
      if (!res.ok) throw new Error('fail');
    } catch {
      setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, done: !done } : r)));
      setError('Nie udało się zaktualizować przypomnienia.');
    }
  }

  async function removeReminder(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error || 'Nie udało się usunąć przypomnienia.');
        return;
      }
      setReminders((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    }
  }

  const todayKey = ymd(today);

  return (
    <div className="cal-layout">
      <div className="grid gap-5">
        <div className="panel-card">
          <div className="cal-head">
            <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label="Poprzedni miesiąc"><ChevronLeft size={18} /></button>
            <h2>{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}>Dziś</button>
              <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label="Następny miesiąc"><ChevronRight size={18} /></button>
            </div>
          </div>
          <div className="cal-grid" role="grid" aria-label={`Kalendarz: ${monthLabel}`}>
            {DOW.map((d) => <div key={d} className="cal-dow">{d}</div>)}
            {cells.map((c) => {
              const evs = events[c.key] || [];
              const visible = evs.slice(0, 3);
              return (
                <div key={c.key} className={`cal-cell ${c.out ? 'out' : ''} ${c.key === todayKey ? 'today' : ''}`}>
                  <div className="cal-daynum"><span>{c.date.getDate()}</span></div>
                  {visible.map((ev) => (
                    ev.href ? (
                      <Link key={`${ev.type}-${ev.id}`} href={ev.href} className={`cal-event ${ev.type} ${ev.done ? 'done' : ''}`} title={ev.label}>
                        {ev.type === 'due' ? '⏰ ' : '🔔 '}{ev.label}
                      </Link>
                    ) : (
                      <span key={`${ev.type}-${ev.id}`} className={`cal-event ${ev.type} ${ev.done ? 'done' : ''}`} title={ev.label}>{ev.label}</span>
                    )
                  ))}
                  {evs.length > 3 && <div className="cal-more">+{evs.length - 3} więcej</div>}
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 p-4 text-xs" style={{ color: 'var(--muted)' }}>
            <span className="inline-flex items-center gap-1.5"><i className="inline-block w-3 h-3 rounded" style={{ background: '#fff1e6', border: '1px solid #f2c9a5' }} /> Przewidywany termin odpowiedzi</span>
            <span className="inline-flex items-center gap-1.5"><i className="inline-block w-3 h-3 rounded" style={{ background: 'var(--mint)', border: '1px solid #b7e6d3' }} /> Przypomnienie</span>
            <span className="inline-flex items-center gap-1.5"><i className="inline-block w-3 h-3 rounded" style={{ background: '#f4fcf8', border: '1.5px solid var(--green)' }} /> Dzisiaj</span>
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-card-head">
            <h2 className="flex items-center gap-2"><Clock size={17} /> Terminy odpowiedzi</h2>
            <span className="badge badge-gray">{dueDocs.length}</span>
          </div>
          <div className="panel-card-body">
            {dueDocs.length === 0 ? (
              <p className="text-sm m-0" style={{ color: 'var(--muted)', lineHeight: 1.65 }}>Żaden dokument nie ma jeszcze wyznaczonego terminu odpowiedzi. Otwórz dokument, podaj datę złożenia pisma i oblicz termin.</p>
            ) : (
              <div className="grid gap-0">
                {dueDocs.map((d) => {
                  const overdue = new Date(d.responseDueAt!).getTime() < Date.now() && d.status !== 'closed';
                  return (
                    <Link key={d.id} href={`/panel/dokumenty/${d.id}`} className="reminder-item">
                      <span className="mt-0.5 shrink-0" style={{ color: overdue ? 'var(--red)' : 'var(--amber)' }}>{overdue ? '⏰' : '📅'}</span>
                      <div className="rmain">
                        <b>{d.title}</b>
                        <small>{overdue ? 'Termin minął: ' : 'Termin: '}{formatDatePl(d.responseDueAt)}{d.submittedAt ? ` · złożono: ${formatShortDate(d.submittedAt)}` : ''}</small>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
            <div className="rule-note mt-4"><b>Pamiętaj:</b> automatyczny termin wyznaczamy tylko dla zweryfikowanych kategorii. Dla pozostałych spraw (np. wycieczki, sprawy nietypowe) ustaw termin ręcznie na podstawie umowy i przepisów.</div>
          </div>
        </div>
      </div>

      <aside className="side-stack">
        <div className="panel-card">
          <div className="panel-card-head"><h2 className="flex items-center gap-2"><CalendarDays size={16} /> Przypomnienia</h2><span className="badge badge-gray">{reminders.length}</span></div>
          <div className="panel-card-body">
            {error && <div className="alert alert-error mb-3 !py-2.5 !text-[.83rem]">{error}</div>}
            {upcoming.length === 0 ? (
              <p className="text-sm m-0 mb-4" style={{ color: 'var(--muted)' }}>Nie masz jeszcze przypomnień. Dodaj pierwsze — pojawi się w kalendarzu i na pulpicie.</p>
            ) : (
              upcoming.map((r) => (
                <div key={r.id} className={`reminder-item ${r.done ? 'done' : ''}`}>
                  <input type="checkbox" className="check" checked={r.done} onChange={(e) => void toggleReminder(r.id, e.target.checked)} aria-label={`Oznacz przypomnienie: ${r.title}`} />
                  <div className="rmain">
                    <b>{r.title}</b>
                    <small>{formatDatePl(r.remindAt)}{r.docTitle ? ` · ${r.docTitle}` : ''}</small>
                    {r.note && <p>{r.note}</p>}
                    {r.documentId && <Link href={`/panel/dokumenty/${r.documentId}`} className="link text-xs inline-block mt-1">Otwórz sprawę</Link>}
                  </div>
                  <button type="button" className="icon-btn danger" onClick={() => void removeReminder(r.id)} aria-label="Usuń przypomnienie"><Trash2 size={14} /></button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-card-head"><h2 className="flex items-center gap-2"><Plus size={16} /> Nowe przypomnienie</h2></div>
          <div className="panel-card-body">
            <form className="case-form" onSubmit={(e) => void addReminder(e)}>
              <div className="field">
                <label className="label" htmlFor="rem-title">Tytuł <span className="req">*</span></label>
                <input id="rem-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="np. Ponaglić sklep e-mailem" maxLength={160} />
              </div>
              <div className="field">
                <label className="label" htmlFor="rem-date">Data <span className="req">*</span></label>
                <input id="rem-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor="rem-doc">Powiązana sprawa (opcjonalnie)</label>
                <select id="rem-doc" className="select" value={docId} onChange={(e) => setDocId(e.target.value)}>
                  <option value="">Bez powiązania</option>
                  {docs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="rem-note">Notatka (opcjonalnie)</label>
                <textarea id="rem-note" className="textarea" style={{ minHeight: 70 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="np. sprawdzić, czy przyszła odpowiedź na e-mail" maxLength={1000} />
              </div>
              <button type="submit" className="btn btn-primary btn-sm btn-block" disabled={saving}>{saving ? 'Dodawanie…' : 'Dodaj przypomnienie'}</button>
            </form>
          </div>
        </div>

        <div className="side-card" style={{ background: 'var(--paper)' }}>
          <h3><Clock size={16} className="text-[color:var(--green-dark)]" /> Jak liczymy terminy?</h3>
          <p>Termin liczy się od dnia otrzymania pisma przez przedsiębiorcę. Nie dodajemy go automatycznie bez Twojej daty złożenia i tylko wtedy, gdy kategoria ma zweryfikowany przepis. Nie otrzymujesz e-maili z przypomnieniami — zaglądaj do kalendarza.</p>
        </div>
      </aside>
    </div>
  );
}
