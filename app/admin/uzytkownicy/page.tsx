import { redirect } from 'next/navigation';
import { Search, UserPlus } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getPlans } from '@/lib/db';
import { formatDatePl, formatShortDate } from '@/lib/format';
import { adminGrantPlan, adminResetUserPassword, updateUserRole } from '@/app/admin/actions';
import Flash from '@/components/admin/Flash';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string; msg?: string; blad?: string }> }) {
  const sp = await searchParams;
  const admin = await getCurrentUser();
  if (!admin) redirect('/logowanie?next=/admin');
  if (admin.role !== 'admin') redirect('/panel');
  const q = (sp.q || '').trim().toLowerCase();
  const plans = (await getPlans(true)).filter((p) => p.id !== 'free');
  const db = await getDb();
  const rowsResult = await db.execute(`SELECT u.id, u.name, u.email, u.role, u.created_at,
        (SELECT COUNT(*) FROM documents d WHERE d.user_id = u.id) AS docs,
        (SELECT COALESCE(SUM(e.complaint_credits + e.response_credits + e.appeal_credits + e.ocr_credits), 0) FROM entitlements e WHERE e.user_id = u.id) AS credits,
        (SELECT COALESCE(SUM(p.amount_grosze), 0) FROM purchases p WHERE p.user_id = u.id AND p.source IN ('stripe','transfer') AND p.status = 'paid') AS spent
       FROM users u ORDER BY u.created_at DESC LIMIT 400`);
  const rows = rowsResult.rows as unknown as { id: string; name: string; email: string; role: string; created_at: string; docs: number; credits: number; spent: number }[];
  const filtered = q ? rows.filter((r) => `${r.name} ${r.email}`.toLowerCase().includes(q)) : rows;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Użytkownicy</h1>
          <p>Zarządzaj rolami, ręcznie nadawaj pakiety (np. w ramach wsparcia lub testów) i ustawiaj nowe hasło, gdy użytkownik je zapomni. Nadane pakiety nie są liczone do przychodu.</p>
        </div>
      </div>
      <Flash msg={sp.msg} blad={sp.blad} />

      <form className="filter-bar" method="get">
        <div className="search-box">
          <Search size={17} />
          <input className="input" name="q" defaultValue={sp.q || ''} placeholder="Szukaj po nazwie lub e-mailu…" aria-label="Szukaj użytkowników" />
        </div>
        <button type="submit" className="btn btn-outline btn-sm">Szukaj</button>
        {q && <span className="text-xs" style={{ color: 'var(--muted)' }}>Wyniki: {filtered.length} z {rows.length}</span>}
      </form>

      <div className="panel-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Użytkownik</th><th>Rola</th><th>Rejestracja</th><th>Dokumenty</th><th>Środki</th><th>Wydatki</th><th>Nadaj pakiet</th><th>Nowe hasło</th><th>Rola</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan={9} className="text-center py-6" style={{ color: 'var(--muted)' }}>Brak użytkowników spełniających kryteria.</td></tr>}
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>{u.name || '—'}</b>
                    {u.id === admin.id && <span className="badge badge-green ml-2">to Ty</span>}
                    <div className="text-xs" style={{ color: 'var(--muted)' }}>{u.email}</div>
                  </td>
                  <td><span className={`badge ${u.role === 'admin' ? 'badge-navy' : 'badge-gray'}`}>{u.role === 'admin' ? 'administrator' : 'użytkownik'}</span></td>
                  <td>{formatDatePl(u.created_at)}</td>
                  <td>{u.docs}</td>
                  <td>{u.credits}</td>
                  <td>{u.spent > 0 ? `${(u.spent / 100).toFixed(2)} zł` : '—'}</td>
                  <td>
                    <form action={adminGrantPlan} className="admin-inline-form">
                      <input type="hidden" name="userId" value={u.id} />
                      <select name="planId" className="select" aria-label={`Pakiet dla ${u.email}`} required>
                        {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      <input name="note" className="input" placeholder="Powód (opcjonalnie)" maxLength={300} aria-label="Notatka do nadania pakietu" />
                      <button type="submit" className="btn btn-primary btn-sm"><UserPlus size={14} /> Nadaj</button>
                    </form>
                  </td>
                  <td>
                    <form action={adminResetUserPassword} className="admin-inline-form">
                      <input type="hidden" name="userId" value={u.id} />
                      <input name="newPassword" className="input" type="text" placeholder="Nowe hasło (min. 10 znaków)" minLength={10} maxLength={200} required autoComplete="off" aria-label={`Nowe hasło dla ${u.email}`} />
                      <button type="submit" className="btn btn-outline btn-sm">Ustaw hasło</button>
                    </form>
                  </td>
                  <td>
                    <form action={updateUserRole} className="admin-inline-form">
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="role" value={u.role === 'admin' ? 'user' : 'admin'} />
                      <button type="submit" className="btn btn-outline btn-sm" disabled={u.id === admin.id}>{u.role === 'admin' ? 'Odbierz admina' : 'Nadaj admina'}</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs mt-3" style={{ color: 'var(--muted-2)' }}>Lista pokazuje maksymalnie 400 najnowszych kont. Ostatnie logowanie nie jest przechowywane. Dane dokumentów nie są widoczne w panelu admina — treści są szyfrowane i przypisane do użytkownika.</p>
    </>
  );
}
