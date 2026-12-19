import { MessageCircleQuestion, Plus, Save, Trash2 } from 'lucide-react';
import { getFaqs } from '@/lib/db';
import { adminDeleteFaq, adminSaveFaq } from '@/app/admin/actions';
import Flash from '@/components/admin/Flash';

export const dynamic = 'force-dynamic';

export default async function AdminContentPage({ searchParams }: { searchParams: Promise<{ msg?: string; blad?: string }> }) {
  const sp = await searchParams;
  const faqs = await getFaqs(false);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Treści i FAQ</h1>
          <p>Zarządzaj pytaniami i odpowiedziami widocznymi na stronie głównej, w cenniku i w zakładce FAQ. Poradniki i strony prawne są w plikach projektu (lib/guides.ts, app/(site)).</p>
        </div>
      </div>
      <Flash msg={sp.msg} blad={sp.blad} />

      <div className="panel-grid-2 items-start">
        <div className="grid gap-4">
          {faqs.length === 0 && <div className="panel-card"><div className="panel-card-body text-sm" style={{ color: 'var(--muted)' }}>Brak pytań w bazie. Dodaj pierwsze po prawej stronie.</div></div>}
          {faqs.map((f, i) => (
            <details key={f.id} className="panel-card" open={i === 0}>
              <summary className="panel-card-head cursor-pointer list-none">
                <h2 className="text-[.95rem] font-extrabold pr-3">{f.question}</h2>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="badge badge-gray">{f.category}</span>
                  {f.published ? <span className="badge badge-green">opublikowane</span> : <span className="badge badge-amber">szkic</span>}
                  <span className="text-xs font-bold" style={{ color: 'var(--green-dark)' }}>Edytuj ▾</span>
                </div>
              </summary>
              <div className="panel-card-body" style={{ borderTop: '1px solid var(--line)' }}>
                <form action={adminSaveFaq} className="admin-form">
                  <input type="hidden" name="id" value={f.id} />
                  <div className="field">
                    <label className="label" htmlFor={`fq-${f.id}`}>Pytanie</label>
                    <input id={`fq-${f.id}`} name="question" className="input" defaultValue={f.question} maxLength={300} required />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`fa-${f.id}`}>Odpowiedź</label>
                    <textarea id={`fa-${f.id}`} name="answer" className="textarea" defaultValue={f.answer} rows={6} maxLength={4000} required />
                  </div>
                  <div className="admin-form-row-3">
                    <div className="field">
                      <label className="label" htmlFor={`fc-${f.id}`}>Kategoria</label>
                      <input id={`fc-${f.id}`} name="category" className="input" defaultValue={f.category} list="faq-cats" maxLength={60} />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor={`fo-${f.id}`}>Kolejność</label>
                      <input id={`fo-${f.id}`} name="sort_order" type="number" className="input" defaultValue={f.sort_order} />
                    </div>
                    <div className="field">
                      <span className="label">Widoczność</span>
                      <label className="inline-flex items-center gap-2 text-sm pt-2.5"><input type="checkbox" name="published" defaultChecked={Boolean(f.published)} /> Opublikowane</label>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button type="submit" className="btn btn-primary btn-sm"><Save size={15} /> Zapisz pytanie</button>
                  </div>
                </form>
                <form action={adminDeleteFaq} className="mt-3 pt-3 flex justify-end" style={{ borderTop: '1px solid var(--line)' }}>
                  <input type="hidden" name="id" value={f.id} />
                  <button type="submit" className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }}><Trash2 size={14} /> Usuń pytanie</button>
                </form>
              </div>
            </details>
          ))}
        </div>

        <aside className="panel-card" style={{ position: 'sticky', top: 84 }}>
          <div className="panel-card-head"><h2 className="flex items-center gap-2"><MessageCircleQuestion size={17} /> Dodaj nowe FAQ</h2></div>
          <div className="panel-card-body">
            <form action={adminSaveFaq} className="admin-form">
              <input type="hidden" name="id" value="0" />
              <div className="field">
                <label className="label" htmlFor="new-fq">Pytanie <span className="req">*</span></label>
                <input id="new-fq" name="question" className="input" placeholder="np. Czy mogę złożyć reklamację bez paragonu?" maxLength={300} required />
              </div>
              <div className="field">
                <label className="label" htmlFor="new-fa">Odpowiedź <span className="req">*</span></label>
                <textarea id="new-fa" name="answer" className="textarea" rows={5} placeholder="Krótka, konkretna odpowiedź zgodna z aktualnymi przepisami." maxLength={4000} required />
              </div>
              <div className="admin-form-row">
                <div className="field">
                  <label className="label" htmlFor="new-fc">Kategoria</label>
                  <input id="new-fc" name="category" className="input" defaultValue="Ogólne" list="faq-cats" maxLength={60} />
                  <datalist id="faq-cats">
                    {Array.from(new Set(faqs.map((f) => f.category))).map((c) => <option key={c} value={c} />)}
                    <option value="Ogólne" /><option value="Płatności" /><option value="Dokumenty" /><option value="Bezpieczeństwo" />
                  </datalist>
                </div>
                <div className="field">
                  <label className="label" htmlFor="new-fo">Kolejność</label>
                  <input id="new-fo" name="sort_order" type="number" className="input" defaultValue={(faqs.reduce((m, f) => Math.max(m, f.sort_order), 0) || 0) + 10} />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked /> Od razu opublikuj</label>
              <button type="submit" className="btn btn-primary btn-sm btn-block"><Plus size={15} /> Dodaj pytanie</button>
            </form>
            <p className="hint">Nie publikuj treści, które nie są zgodne z aktualnym stanem prawnym. Odpowiedzi powinny być krótkie i nie mogą gwarantować wyniku sprawy.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
