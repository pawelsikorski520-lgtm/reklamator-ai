import { Save } from 'lucide-react';
import { getCategories } from '@/lib/db';
import { adminUpdateCategory } from '@/app/admin/actions';
import Flash from '@/components/admin/Flash';
import CategoryIcon from '@/components/Icon';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<{ msg?: string; blad?: string }> }) {
  const sp = await searchParams;
  const categories = await getCategories(false);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Kategorie spraw</h1>
          <p>Edytuj nazwy, opisy SEO, checklisty i terminy odpowiedzi. Termin automatyczny zadziała tylko wtedy, gdy jest zweryfikowany i podasz liczbę dni. Bez tego kalendarz nie wyznaczy terminu sam.</p>
        </div>
      </div>
      <Flash msg={sp.msg} blad={sp.blad} />

      <div className="grid gap-4">
        {categories.map((c) => (
          <details key={c.id} className="panel-card" open={false}>
            <summary className="panel-card-head cursor-pointer list-none" style={{ marginBottom: 0 }}>
              <h2 className="flex items-center gap-2.5"><CategoryIcon name={c.icon} size={18} /> {c.name} <span className="badge badge-gray">/{c.slug}</span></h2>
              <div className="flex flex-wrap items-center gap-1.5">
                {c.responseVerified && c.responseDays !== null ? <span className="badge badge-green">{c.responseDays} dni (auto)</span> : <span className="badge badge-amber">termin ręczny</span>}
                {c.active ? <span className="badge badge-green">aktywna</span> : <span className="badge badge-red">ukryta</span>}
                <span className="text-xs font-bold" style={{ color: 'var(--green-dark)' }}>Edytuj ▾</span>
              </div>
            </summary>
            <form action={adminUpdateCategory} className="panel-card-body" style={{ borderTop: '1px solid var(--line)' }}>
              <input type="hidden" name="id" value={c.id} />
              <div className="admin-form">
                <div className="admin-form-row-3">
                  <div className="field">
                    <label className="label" htmlFor={`cname-${c.id}`}>Nazwa kategorii</label>
                    <input id={`cname-${c.id}`} name="name" className="input" defaultValue={c.name} maxLength={120} />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`corder-${c.id}`}>Kolejność</label>
                    <input id={`corder-${c.id}`} name="sort_order" type="number" className="input" defaultValue={c.sort_order} />
                  </div>
                  <div className="field">
                    <span className="label">Widoczność</span>
                    <label className="inline-flex items-center gap-2 text-sm pt-2.5"><input type="checkbox" name="active" defaultChecked={Boolean(c.active)} /> Kategoria aktywna (widoczna w generatorze i SEO)</label>
                  </div>
                </div>
                <div className="field">
                  <label className="label" htmlFor={`cdesc-${c.id}`}>Krótki opis (generator, karty, lista)</label>
                  <textarea id={`cdesc-${c.id}`} name="description" className="textarea" style={{ minHeight: 70 }} defaultValue={c.description} maxLength={600} />
                </div>
                <div className="field">
                  <label className="label" htmlFor={`cintro-${c.id}`}>Wstęp na stronie kategorii (SEO)</label>
                  <textarea id={`cintro-${c.id}`} name="intro" className="textarea" style={{ minHeight: 86 }} defaultValue={c.intro} maxLength={1500} />
                </div>
                <div className="admin-form-row">
                  <div className="field">
                    <label className="label" htmlFor={`cseot-${c.id}`}>Tytuł SEO (meta title)</label>
                    <input id={`cseot-${c.id}`} name="seo_title" className="input" defaultValue={c.seo_title} maxLength={180} />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`ckey-${c.id}`}>Słowa kluczowe (po przecinku)</label>
                    <input id={`ckey-${c.id}`} name="keywords" className="input" defaultValue={c.keywords} maxLength={300} />
                  </div>
                </div>
                <div className="field">
                  <label className="label" htmlFor={`cseod-${c.id}`}>Opis SEO (meta description)</label>
                  <textarea id={`cseod-${c.id}`} name="seo_description" className="textarea" style={{ minHeight: 64 }} defaultValue={c.seo_description} maxLength={320} />
                </div>
                <div className="admin-form-row-3">
                  <div className="field">
                    <label className="label" htmlFor={`cdays-${c.id}`}>Termin odpowiedzi (dni)</label>
                    <input id={`cdays-${c.id}`} name="response_days" type="number" min={1} max={365} className="input" defaultValue={c.responseDays ?? ''} placeholder="puste = brak automatu" />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`cbasis-${c.id}`}>Podstawa terminu (przepis)</label>
                    <input id={`cbasis-${c.id}`} name="response_basis" className="input" defaultValue={c.responseBasis} placeholder="np. art. 7a ustawy o prawach konsumenta" maxLength={300} />
                  </div>
                  <div className="field">
                    <span className="label">Weryfikacja terminu</span>
                    <label className="inline-flex items-start gap-2 text-sm pt-2.5"><input type="checkbox" name="response_verified" defaultChecked={Boolean(c.responseVerified)} className="mt-0.5" /> Termin zweryfikowany — pozwól wyznaczać automatycznie</label>
                  </div>
                </div>
                <div className="field">
                  <label className="label" htmlFor={`cnote-${c.id}`}>Wyjaśnienie terminu dla użytkownika</label>
                  <textarea id={`cnote-${c.id}`} name="response_note" className="textarea" style={{ minHeight: 70 }} defaultValue={c.responseNote} maxLength={800} placeholder="Krótko: od kiedy liczy się termin i co oznacza brak odpowiedzi. Dla niezweryfikowanych kategorii napisz, że termin wynika z umowy." />
                </div>
                <div className="admin-form-row">
                  <div>
                    <span className="label">Proponowane żądania w generatorze</span>
                    <div className="flex flex-wrap gap-1.5">{c.claimOptions.map((o) => <span key={o} className="badge badge-gray !whitespace-normal !text-left">{o}</span>)}</div>
                  </div>
                  <div>
                    <span className="label">Checklista „Przygotuj wcześniej”</span>
                    <ul className="text-xs grid gap-1 m-0 pl-4 list-disc" style={{ color: 'var(--muted)' }}>{c.checklist.map((o) => <li key={o}>{o}</li>)}</ul>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn btn-primary btn-sm"><Save size={15} /> Zapisz kategorię</button>
                </div>
              </div>
            </form>
          </details>
        ))}
      </div>
      <p className="text-xs mt-4" style={{ color: 'var(--muted-2)' }}>Listy żądań i checklistę zmieniasz w kodzie (lib/seed.ts) — tutaj edytujesz opisy, SEO i terminy. Po zmianie terminu sprawdź, czy przepis nadal obowiązuje.</p>
    </>
  );
}
