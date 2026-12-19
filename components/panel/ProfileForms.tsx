'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, CircleAlert, KeyRound, LoaderCircle, Save, Trash2, UserRound } from 'lucide-react';

export default function ProfileForms({
  initial,
}: {
  initial: { name: string; email: string; address: string; city: string; postalCode: string };
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [address, setAddress] = useState(initial.address);
  const [city, setCity] = useState(initial.city);
  const [postalCode, setPostalCode] = useState(initial.postalCode);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [deletePassword, setDeletePassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteMsg, setDeleteMsg] = useState<string | null>(null);

  async function call(url: string, body: unknown) {
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      return { ok: res.ok && Boolean(data.ok), error: data.error, message: data.message };
    } catch {
      return { ok: false, error: 'Brak połączenia z serwerem. Spróbuj ponownie.' };
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    if (name.trim().length < 2) return setProfileMsg({ ok: false, text: 'Podaj imię i nazwisko (co najmniej 2 znaki).' });
    setProfileBusy(true);
    try {
      const res = await fetch('/api/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, address, city, postalCode }) });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !data.ok) {
        setProfileMsg({ ok: false, text: data.error || 'Nie udało się zapisać danych.' });
        return;
      }
      setProfileMsg({ ok: true, text: data.message || 'Dane zostały zapisane.' });
      router.refresh();
    } catch {
      setProfileMsg({ ok: false, text: 'Brak połączenia z serwerem. Spróbuj ponownie.' });
    } finally {
      setProfileBusy(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    if (currentPassword.length < 1) return setPasswordMsg({ ok: false, text: 'Podaj dotychczasowe hasło.' });
    if (newPassword.length < 10) return setPasswordMsg({ ok: false, text: 'Nowe hasło musi mieć co najmniej 10 znaków.' });
    setPasswordBusy(true);
    const r = await call('/api/profile/password', { currentPassword, newPassword });
    setPasswordBusy(false);
    if (!r.ok) return setPasswordMsg({ ok: false, text: r.error || 'Nie udało się zmienić hasła.' });
    setPasswordMsg({ ok: true, text: r.message || 'Hasło zostało zmienione.' });
    setCurrentPassword('');
    setNewPassword('');
  }

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setDeleteMsg(null);
    if (!deletePassword) return setDeleteMsg('Podaj hasło, aby potwierdzić.');
    if (confirm !== 'USUŃ') return setDeleteMsg('Wpisz dokładnie USUŃ, aby potwierdzić usunięcie konta.');
    if (!window.confirm('Usunięcie konta jest nieodwracalne. Usuniemy Twoje dokumenty, pliki, notatki i przypomnienia. Kontynuować?')) return;
    setDeleteBusy(true);
    const r = await call('/api/profile/delete', { password: deletePassword, confirm });
    setDeleteBusy(false);
    if (!r.ok) return setDeleteMsg(r.error || 'Nie udało się usunąć konta.');
    router.push('/');
    router.refresh();
  }

  return (
    <div className="panel-grid-2">
      <div className="grid gap-5">
        <form className="panel-card" onSubmit={(e) => void saveProfile(e)}>
          <div className="panel-card-head"><h2 className="flex items-center gap-2"><UserRound size={17} /> Dane osobowe</h2></div>
          <div className="panel-card-body">
            {profileMsg && <div className={`alert ${profileMsg.ok ? 'alert-success' : 'alert-error'} mb-4`}>{profileMsg.ok ? <CheckCircle2 size={17} /> : <CircleAlert size={17} />}<span>{profileMsg.text}</span></div>}
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="profile-name">Imię i nazwisko <span className="req">*</span></label>
                <input id="profile-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
              <div className="field">
                <label className="label" htmlFor="profile-email">Adres e-mail (login)</label>
                <input id="profile-email" className="input" value={initial.email} disabled readOnly />
                <div className="hint">Zmiana adresu e-mail nie jest dostępna w panelu. Napisz do nas przez formularz kontaktowy.</div>
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="profile-address">Ulica i numer</label>
                <input id="profile-address" className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="np. ul. Polna 12/4" autoComplete="street-address" />
                <div className="hint">Te dane są automatycznie podpowiadane w generatorze pism.</div>
              </div>
              <div className="field">
                <label className="label" htmlFor="profile-postal">Kod pocztowy</label>
                <input id="profile-postal" className="input" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="00-001" autoComplete="postal-code" />
              </div>
              <div className="field">
                <label className="label" htmlFor="profile-city">Miejscowość</label>
                <input id="profile-city" className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="np. Warszawa" autoComplete="address-level2" />
              </div>
            </div>
            <div className="mt-5">
              <button type="submit" className="btn btn-primary btn-sm" disabled={profileBusy}>{profileBusy ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />} Zapisz dane</button>
            </div>
          </div>
        </form>

        <form className="panel-card" onSubmit={(e) => void changePassword(e)}>
          <div className="panel-card-head"><h2 className="flex items-center gap-2"><KeyRound size={17} /> Zmiana hasła</h2></div>
          <div className="panel-card-body">
            {passwordMsg && <div className={`alert ${passwordMsg.ok ? 'alert-success' : 'alert-error'} mb-4`}>{passwordMsg.ok ? <CheckCircle2 size={17} /> : <CircleAlert size={17} />}<span>{passwordMsg.text}</span></div>}
            <div className="form-grid">
              <div className="field span-2">
                <label className="label" htmlFor="current-password">Dotychczasowe hasło <span className="req">*</span></label>
                <input id="current-password" className="input" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="new-password">Nowe hasło <span className="req">*</span></label>
                <input id="new-password" className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="min. 10 znaków, wielka i mała litera oraz cyfra" />
                <div className="hint">Po zmianie hasła pozostaniesz zalogowany na tym urządzeniu.</div>
              </div>
            </div>
            <div className="mt-5">
              <button type="submit" className="btn btn-primary btn-sm" disabled={passwordBusy}>{passwordBusy ? <LoaderCircle size={15} className="animate-spin" /> : <KeyRound size={15} />} Zmień hasło</button>
            </div>
          </div>
        </form>
      </div>

      <aside className="side-stack">
        <div className="panel-card">
          <div className="panel-card-head"><h2 className="flex items-center gap-2"><ShieldNote /> Prywatność i dane</h2></div>
          <div className="panel-card-body text-sm" style={{ color: 'var(--muted)', lineHeight: 1.7 }}>
            <p className="mt-0">Dane Twoich dokumentów, odpowiedzi sprzedawcy, notatki i pliki są szyfrowane na serwerze (AES-256-GCM). Hasło przechowujemy wyłącznie jako skrót scrypt.</p>
            <p>Nie wykorzystujemy Twoich treści do trenowania modeli AI. Więcej informacji znajdziesz w <a href="/polityka-prywatnosci" className="link">Polityce prywatności</a>.</p>
            <a href="/panel/platnosci" className="btn btn-outline btn-sm btn-block mt-2">Historia płatności</a>
          </div>
        </div>

        <form className="panel-card" style={{ borderColor: '#f0c8c3' }} onSubmit={(e) => void deleteAccount(e)}>
          <div className="panel-card-head"><h2 className="flex items-center gap-2" style={{ color: 'var(--red)' }}><Trash2 size={17} /> Usuń konto i dane</h2></div>
          <div className="panel-card-body">
            <p className="text-sm mt-0" style={{ color: 'var(--muted)', lineHeight: 1.65 }}>Usunięcie konta jest nieodwracalne. Usuniemy Twoje dokumenty, pliki, notatki, przypomnienia i zgłoszenia. Rekordy płatności pozostaną zanonimizowane, zgodnie z obowiązkami księgowymi.</p>
            {deleteMsg && <div className="alert alert-error mb-3 !py-2.5 !text-[.83rem]"><CircleAlert size={16} /><span>{deleteMsg}</span></div>}
            <div className="form-grid" style={{ gap: 12 }}>
              <div className="field span-2">
                <label className="label" htmlFor="delete-password">Hasło <span className="req">*</span></label>
                <input id="delete-password" className="input" type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} autoComplete="current-password" />
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="delete-confirm">Wpisz <b>USUŃ</b>, aby potwierdzić <span className="req">*</span></label>
                <input id="delete-confirm" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="USUŃ" autoComplete="off" />
              </div>
            </div>
            <button type="submit" className="btn btn-danger btn-sm btn-block mt-4" disabled={deleteBusy || !deletePassword || confirm !== 'USUŃ'}>
              {deleteBusy ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />} Trwale usuń konto
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

function ShieldNote() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    </svg>
  );
}
