import { Info, Plus, Save, Star, Trash2 } from 'lucide-react';
import { getDb } from '@/lib/db';
import { formatShortDate } from '@/lib/format';
import { adminDeleteTestimonial, adminSaveTestimonial } from '@/app/admin/actions';
import Flash from '@/components/admin/Flash';

export const dynamic = 'force-dynamic';

export default async function AdminTestimonialsPage({ searchParams }: { searchParams: Promise<{ msg?: string; blad?: string }> }) {
  const sp = await searchParams;
  const db = await getDb();
  const rowsResult = await db.execute('SELECT * FROM testimonials ORDER BY created_at DESC');
  const rows = rowsResult.rows as unknown as { id: string; author: string; city: string; content: string; rating: number; approved: number; created_at: string }[];
  const approvedCount = rows.filter((r) => r.approved).length;
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Opinie klientów</h1>
          <p>Sekcja opinii na stronie głównej pojawia się tylko wtedy, gdy dodasz prawdziwe, zatwierdzone opinie. Nie generujemy wymyślonych recenzji.</p>
        </div>
      </div>
      <Flash msg={sp.msg} blad={sp.blad} />

      <div className="alert alert-info mb-5">
        <Info size={18} />
        <span><b>Zasada:</b> dodawaj wyłącznie opinie osób, które naprawdę korzystały z aplikacji i wyraziły zgodę na publikację. Nie publikuj opinii wymyślonych, zanonimizowanych bez zgody ani takich, które obiecują wynik sprawy. Obecnie opublikowanych: <b>{approvedCount}</b> z {rows.length}.</span>
      </div>

      <div className="panel-grid-2 items-start">
        <div className="grid gap-4">
          {rows.length === 0 && (
            <div className="panel-card"><div className="empty-state"><div className="ico"><Star size={25} /></div><h3>Brak opinii</h3><p>Dodaj pierwszą opinię po prawej stronie. Do czasu dodania zatwierdzonej opinii sekcja na stronie głównej pozostaje ukryta.</p></div></div>
          )}
          {rows.map((t) => (
            <details key={t.id} className="panel-card">
              <summary className="panel-card-head cursor-pointer list-none">
                <div className="min-w-0">
                  <h2 className="text-[.95rem]">{t.author}{t.city ? `, ${t.city}` : ''}</h2>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{'★'.repeat(t.rating)}{'☆'.repeat(5 - t.rating)} · {formatShortDate(t.created_at)}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {t.approved ? <span className="badge badge-green">opublikowana</span> : <span className="badge badge-amber">szkic</span>}
                  <span className="text-xs font-bold" style={{ color: 'var(--green-dark)' }}>Edytuj ▾</span>
                </div>
              </summary>
              <div className="panel-card-body" style={{ borderTop: '1px solid var(--line)' }}>
                <form action={adminSaveTestimonial} className="admin-form">
                  <input type="hidden" name="id" value={t.id} />
                  <div className="admin-form-row-3">
                    <div className="field"><label className="label" htmlFor={`ta-${t.id}`}>Autor</label><input id={`ta-${t.id}`} name="author" className="input" defaultValue={t.author} maxLength={80} required /></div>
                    <div className="field"><label className="label" htmlFor={`tc-${t.id}`}>Miejscowość</label><input id={`tc-${t.id}`} name="city" className="input" defaultValue={t.city} maxLength={80} /></div>
                    <div className="field"><label className="label" htmlFor={`tr-${t.id}`}>Ocena</label><select id={`tr-${t.id}`} name="rating" className="select" defaultValue={String(t.rating)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select></div>
                  </div>
                  <div className="field"><label className="label" htmlFor={`tt-${t.id}`}>Treść opinii</label><textarea id={`tt-${t.id}`} name="content" className="textarea" rows={4} defaultValue={t.content} maxLength={1200} required /></div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="approved" defaultChecked={Boolean(t.approved)} /> Zatwierdzona do publikacji</label>
                    <button type="submit" className="btn btn-primary btn-sm"><Save size={15} /> Zapisz opinię</button>
                  </div>
                </form>
                <form action={adminDeleteTestimonial} className="mt-3 pt-3 flex justify-end" style={{ borderTop: '1px solid var(--line)' }}>
                  <input type="hidden" name="id" value={t.id} />
                  <button type="submit" className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }}><Trash2 size={14} /> Usuń opinię</button>
                </form>
              </div>
            </details>
          ))}
        </div>

        <aside className="panel-card" style={{ position: 'sticky', top: 84 }}>
          <div className="panel-card-head"><h2 className="flex items-center gap-2"><Plus size={17} /> Dodaj opinię</h2></div>
          <div className="panel-card-body">
            <form action={adminSaveTestimonial} className="admin-form">
              <input type="hidden" name="id" value="" />
              <div className="admin-form-row">
                <div className="field"><label className="label" htmlFor="new-ta">Autor (imię lub inicjały) <span className="req">*</span></label><input id="new-ta" name="author" className="input" placeholder="np. Anna K." maxLength={80} required /></div>
                <div className="field"><label className="label" htmlFor="new-tc">Miejscowość</label><input id="new-tc" name="city" className="input" placeholder="np. Poznań" maxLength={80} /></div>
              </div>
              <div className="field"><label className="label" htmlFor="new-tr">Ocena</label><select id="new-tr" name="rating" className="select" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select></div>
              <div className="field"><label className="label" htmlFor="new-tt">Treść opinii <span className="req">*</span></label><textarea id="new-tt" name="content" className="textarea" rows={5} placeholder="Prawdziwa opinia osoby, która korzystała z aplikacji." maxLength={1200} required /></div>
              <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="approved" /> Zatwierdzona do publikacji</label>
              <button type="submit" className="btn btn-primary btn-sm btn-block"><Plus size={15} /> Dodaj opinię</button>
            </form>
            <p className="hint">Bez zaznaczenia „zatwierdzona” opinia zapisze się jako szkic i nie pojawi się na stronie. Publikuj dopiero po sprawdzeniu treści i uzyskaniu zgody autora.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
