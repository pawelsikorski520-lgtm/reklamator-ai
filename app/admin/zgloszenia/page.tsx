import { Mail, Save, Trash2 } from 'lucide-react';
import { getDb } from '@/lib/db';
import { decryptText } from '@/lib/crypto';
import { formatDatePl } from '@/lib/format';
import { TICKET_STATUS_LABELS, TICKET_TYPES } from '@/lib/constants';
import { adminDeleteTicket, adminUpdateTicket } from '@/app/admin/actions';
import Flash from '@/components/admin/Flash';

export const dynamic = 'force-dynamic';

const TYPE_LABELS: Record<string, string> = Object.fromEntries(TICKET_TYPES.map((t) => [t.value, t.label]));
const SEV_LABELS: Record<string, string> = { low: 'Drobny', normal: 'Normalny', high: 'Blokuje korzystanie', critical: 'Pilne / bezpieczeństwo' };
const SEV_STYLE: Record<string, string> = { low: 'badge-gray', normal: 'badge-blue', high: 'badge-amber', critical: 'badge-red' };

export default async function AdminTicketsPage({ searchParams }: { searchParams: Promise<{ msg?: string; blad?: string }> }) {
  const sp = await searchParams;
  const db = await getDb();
  const rowsResult = await db.execute("SELECT * FROM tickets ORDER BY CASE status WHEN 'new' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END, created_at DESC LIMIT 300");
  const rows = rowsResult.rows as unknown as { id: string; user_id: string | null; name: string; email: string; type: string; subject: string; message_enc: string; page_url: string | null; severity: string | null; status: string; admin_note: string | null; created_at: string }[];
  const newCount = rows.filter((r) => r.status === 'new').length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Zgłoszenia i kontakt</h1>
          <p>Wiadomości z formularza kontaktowego oraz zgłoszenia błędów. Treść wiadomości jest odszyfrowywana tylko w panelu administratora.</p>
        </div>
        <span className="badge badge-amber">Nowe: {newCount}</span>
      </div>
      <Flash msg={sp.msg} blad={sp.blad} />

      {rows.length === 0 && (
        <div className="panel-card"><div className="empty-state"><div className="ico"><Mail size={25} /></div><h3>Brak zgłoszeń</h3><p>Gdy użytkownik wyśle wiadomość przez formularz kontaktowy lub zgłosi błąd, pojawi się tutaj.</p></div></div>
      )}

      <div className="grid gap-4">
        {rows.map((t) => (
          <article key={t.id} className="panel-card">
            <div className="panel-card-head">
              <div className="min-w-0">
                <h2 className="text-[.98rem] mb-1">{t.subject}</h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs" style={{ color: 'var(--muted)' }}>
                  <span className={`badge ${t.status === 'new' ? 'badge-amber' : t.status === 'closed' ? 'badge-gray' : 'badge-blue'}`}>{TICKET_STATUS_LABELS[t.status] || t.status}</span>
                  <span className="badge badge-gray">{TYPE_LABELS[t.type] || t.type}</span>
                  {t.severity && <span className={`badge ${SEV_STYLE[t.severity] || 'badge-gray'}`}>{SEV_LABELS[t.severity] || t.severity}</span>}
                  <span>{t.name} · <a href={`mailto:${t.email}?subject=${encodeURIComponent(`Re: ${t.subject}`)}`} className="link">{t.email}</a></span>
                  <span>· {formatDatePl(t.created_at, true)}</span>
                </div>
              </div>
              <a href={`mailto:${t.email}?subject=${encodeURIComponent(`Re: ${t.subject}`)}`} className="btn btn-outline btn-sm"><Mail size={14} /> Odpowiedz e-mailem</a>
            </div>
            <div className="panel-card-body">
              <div className="p-4 rounded-xl text-sm whitespace-pre-wrap mb-4" style={{ background: 'var(--paper)', border: '1px solid var(--line)', lineHeight: 1.65 }}>{decryptText(t.message_enc)}</div>
              {t.page_url && <p className="text-xs mb-3" style={{ color: 'var(--muted)' }}>Strona zgłoszenia: <code>{t.page_url}</code>{t.user_id ? ' · użytkownik zalogowany' : ' · gość'}</p>}
              <form action={adminUpdateTicket} className="admin-form">
                <input type="hidden" name="id" value={t.id} />
                <div className="admin-form-row">
                  <div className="field">
                    <label className="label" htmlFor={`ts-${t.id}`}>Status zgłoszenia</label>
                    <select id={`ts-${t.id}`} name="status" className="select" defaultValue={t.status}>
                      {Object.entries(TICKET_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`tn-${t.id}`}>Notatka wewnętrzna administratora</label>
                    <textarea id={`tn-${t.id}`} name="admin_note" className="textarea" style={{ minHeight: 60 }} defaultValue={t.admin_note || ''} placeholder="np. odpowiedziano e-mailem 20.12, błąd naprawiony" maxLength={2000} />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs" style={{ color: 'var(--muted-2)' }}>ID: <span className="mono">{t.id.slice(0, 8)}</span></span>
                  <button type="submit" className="btn btn-primary btn-sm"><Save size={14} /> Zapisz zgłoszenie</button>
                </div>
              </form>
              <form action={adminDeleteTicket} className="mt-2 flex justify-end">
                <input type="hidden" name="id" value={t.id} />
                <button type="submit" className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }}><Trash2 size={14} /> Usuń zgłoszenie</button>
              </form>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
