'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FileText, Plus, Search } from 'lucide-react';
import { STATUS_LABELS, STATUS_OPTIONS } from '@/lib/constants';
import { formatShortDate } from '@/lib/format';

export interface DocListRow {
  id: string;
  title: string;
  documentType: string;
  status: string;
  categoryName: string;
  updatedAt: string;
  submittedAt: string | null;
  responseDueAt: string | null;
  rating: number | null;
}

function badge(status: string): string {
  if (status === 'draft') return 'badge-amber';
  if (status === 'answered') return 'badge-blue';
  if (status === 'closed') return 'badge-gray';
  if (status === 'appeal') return 'badge-purple';
  return 'badge-green';
}

export default function DocumentsBrowser({ docs, canCreate }: { docs: DocListRow[]; canCreate: boolean }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter((d) => {
      if (status !== 'all' && d.status !== status) return false;
      if (!q) return true;
      return [d.title, d.categoryName, STATUS_LABELS[d.status] || ''].some((v) => v.toLowerCase().includes(q));
    });
  }, [docs, query, status]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: docs.length };
    for (const d of docs) map[d.status] = (map[d.status] || 0) + 1;
    return map;
  }, [docs]);

  return (
    <>
      <div className="filter-bar">
        <div className="search-box">
          <Search size={17} />
          <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Szukaj po tytule, kategorii lub statusie…" aria-label="Szukaj dokumentów" />
        </div>
      </div>
      <div className="filter-chips mb-5">
        <button type="button" className={`filter-chip ${status === 'all' ? 'active' : ''}`} onClick={() => setStatus('all')}>Wszystkie ({counts.all || 0})</button>
        {STATUS_OPTIONS.map((s) => (
          <button key={s.value} type="button" className={`filter-chip ${status === s.value ? 'active' : ''}`} onClick={() => setStatus(s.value)}>
            {s.label} ({counts[s.value] || 0})
          </button>
        ))}
      </div>

      <div className="panel-card">
        {docs.length === 0 ? (
          <div className="empty-state">
            <div className="ico"><FileText size={26} /></div>
            <h3>Nie masz jeszcze dokumentów</h3>
            <p>Wygeneruj pierwszą reklamację lub odwołanie. Wybierz kategorię, opisz sprawę, a my przygotujemy pismo z podstawą prawną.</p>
            <Link href="/generator" className="btn btn-primary">Stwórz reklamację <ArrowRight size={16} /></Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="ico"><Search size={24} /></div>
            <h3>Brak wyników</h3>
            <p>Żaden dokument nie pasuje do podanych filtrów. Zmień frazę lub wybierz inny status.</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => { setQuery(''); setStatus('all'); }}>Wyczyść filtry</button>
          </div>
        ) : (
          <div className="doc-list">
            {filtered.map((d) => (
              <Link key={d.id} href={`/panel/dokumenty/${d.id}`} className="doc-row">
                <span className="doc-ico"><FileText size={18} /></span>
                <div className="doc-main">
                  <span className="doc-title">{d.title}</span>
                  <div className="doc-meta">
                    <span className={`badge ${badge(d.status)}`}>{STATUS_LABELS[d.status] || d.status}</span>
                    <span>{d.categoryName || 'Sprawa'}</span>
                    <span>Aktualizacja: {formatShortDate(d.updatedAt)}</span>
                    {d.responseDueAt && <span>Termin odpowiedzi: {formatShortDate(d.responseDueAt)}</span>}
                    {d.rating ? <span>Ocena: {d.rating}/5</span> : null}
                  </div>
                </div>
                <span className="doc-side"><ArrowRight size={16} /></span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {docs.length > 0 && filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 text-xs" style={{ color: 'var(--muted)' }}>
          <span>Wyświetlono {filtered.length} z {docs.length} dokumentów.</span>
          {canCreate ? (
            <Link href="/generator" className="link inline-flex items-center gap-1"><Plus size={14} /> Nowa reklamacja</Link>
          ) : (
            <Link href="/cennik?plan=standard" className="link inline-flex items-center gap-1"><Plus size={14} /> Dokup dokument</Link>
          )}
        </div>
      )}
    </>
  );
}
