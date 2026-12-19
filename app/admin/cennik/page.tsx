import { Save } from 'lucide-react';
import { getPlans } from '@/lib/db';
import { adminUpdatePlan } from '@/app/admin/actions';
import Flash from '@/components/admin/Flash';

export const dynamic = 'force-dynamic';

export default async function AdminPlansPage({ searchParams }: { searchParams: Promise<{ msg?: string; blad?: string }> }) {
  const sp = await searchParams;
  const plans = await getPlans(false);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Cennik i pakiety</h1>
          <p>Zmień ceny, limity dokumentów i funkcje pakietów. Zmiany działają od razu w cenniku i przy nowych płatnościach Stripe. Cena pakietu darmowego musi pozostać 0 zł.</p>
        </div>
      </div>
      <Flash msg={sp.msg} blad={sp.blad} />

      <div className="grid gap-5">
        {plans.map((p) => (
          <form key={p.id} action={adminUpdatePlan} className="panel-card">
            <div className="panel-card-head">
              <h2>{p.name} <span className="badge badge-gray ml-1">{p.id}</span> {p.active ? <span className="badge badge-green ml-1">aktywny</span> : <span className="badge badge-red ml-1">ukryty</span>}</h2>
              <button type="submit" className="btn btn-primary btn-sm"><Save size={15} /> Zapisz pakiet</button>
            </div>
            <div className="panel-card-body">
              <input type="hidden" name="id" value={p.id} />
              <div className="admin-form">
                <div className="admin-form-row-3">
                  <div className="field">
                    <label className="label" htmlFor={`name-${p.id}`}>Nazwa pakietu</label>
                    <input id={`name-${p.id}`} name="name" className="input" defaultValue={p.name} maxLength={80} />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`price-${p.id}`}>Cena (zł, brutto)</label>
                    <input id={`price-${p.id}`} name="price" className="input" defaultValue={(p.price_grosze / 100).toFixed(2).replace('.', ',')} inputMode="decimal" disabled={p.id === 'free'} />
                    {p.id === 'free' && <input type="hidden" name="price" value="0" />}
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`badge-${p.id}`}>Etykieta (badge)</label>
                    <input id={`badge-${p.id}`} name="badge" className="input" defaultValue={p.badge} placeholder="np. Najczęściej wybierany" maxLength={40} />
                  </div>
                </div>
                <div className="field">
                  <label className="label" htmlFor={`tag-${p.id}`}>Krótki opis pod nazwą</label>
                  <input id={`tag-${p.id}`} name="tagline" className="input" defaultValue={p.tagline} maxLength={300} />
                </div>
                <div className="admin-form-row-3">
                  <div className="field">
                    <label className="label" htmlFor={`complaint-${p.id}`}>Dokumenty (reklamacje)</label>
                    <input id={`complaint-${p.id}`} name="complaint_credits" type="number" min={0} max={99} className="input" defaultValue={p.complaint_credits} />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`response-${p.id}`}>Analizy odpowiedzi</label>
                    <input id={`response-${p.id}`} name="response_credits" type="number" min={0} max={99} className="input" defaultValue={p.response_credits} />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`appeal-${p.id}`}>Odwołania / odpowiedzi</label>
                    <input id={`appeal-${p.id}`} name="appeal_credits" type="number" min={0} max={99} className="input" defaultValue={p.appeal_credits} />
                  </div>
                </div>
                <div className="admin-form-row-3">
                  <div className="field">
                    <label className="label" htmlFor={`ocr-${p.id}`}>Analizy zdjęć (OCR)</label>
                    <input id={`ocr-${p.id}`} name="ocr_credits" type="number" min={0} max={99} className="input" defaultValue={p.ocr_credits} />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`rev-${p.id}`}>Korekty AI na dokument</label>
                    <input id={`rev-${p.id}`} name="revisions_per_doc" type="number" min={0} max={20} className="input" defaultValue={p.revisions_per_doc} />
                  </div>
                  <div className="field">
                    <span className="label">Formaty i widoczność</span>
                    <div className="flex flex-wrap gap-4 text-sm pt-2">
                      <label className="inline-flex items-center gap-2"><input type="checkbox" name="pdf_allowed" defaultChecked={Boolean(p.pdf_allowed)} /> PDF</label>
                      <label className="inline-flex items-center gap-2"><input type="checkbox" name="docx_allowed" defaultChecked={Boolean(p.docx_allowed)} /> DOCX</label>
                      <label className="inline-flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={Boolean(p.active)} /> aktywny</label>
                    </div>
                  </div>
                </div>
                <div className="field">
                  <label className="label" htmlFor={`features-${p.id}`}>Lista funkcji (jedna w linii) — widoczna w cenniku</label>
                  <textarea id={`features-${p.id}`} name="features" className="textarea" style={{ minHeight: 120 }} defaultValue={p.features.join('\n')} rows={6} />
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn btn-primary btn-sm"><Save size={15} /> Zapisz pakiet {p.name}</button>
                </div>
              </div>
            </div>
          </form>
        ))}
      </div>
      <p className="text-xs mt-4" style={{ color: 'var(--muted-2)' }}>Ceny zapisujemy w groszach. Płatnego pakietu nie można ustawić na mniej niż 1 zł. Zmiana ceny nie wpływa na już opłacone zamówienia ani na nadane wcześniej uprawnienia.</p>
    </>
  );
}
