'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getDb, getPlan, logEvent, nowIso } from '@/lib/db';
import { fulfillPurchase, grantPlanByAdmin } from '@/lib/payments';
import { scryptPassword } from '@/lib/crypto';

function str(fd: FormData, key: string): string {
  return String(fd.get(key) ?? '').trim();
}
function num(fd: FormData, key: string, fallback = 0): number {
  const n = Number(str(fd, key).replace(',', '.'));
  return Number.isFinite(n) ? n : fallback;
}
function int(fd: FormData, key: string, fallback = 0): number {
  const n = parseInt(str(fd, key), 10);
  return Number.isFinite(n) ? n : fallback;
}
function bool(fd: FormData, key: string): number {
  return fd.get(key) === 'on' || fd.get(key) === '1' ? 1 : 0;
}

function done(path: string, message: string): never {
  redirect(`${path}?msg=${encodeURIComponent(message)}`);
}
function fail(path: string, message: string): never {
  redirect(`${path}?blad=${encodeURIComponent(message)}`);
}

async function guard(path: string) {
  const admin = await requireAdmin();
  if (!admin) redirect(`/logowanie?next=${encodeURIComponent(path)}`);
  return admin;
}

export async function updateUserRole(fd: FormData) {
  const path = '/admin/uzytkownicy';
  const admin = await guard(path);
  const userId = str(fd, 'userId');
  const role = str(fd, 'role') === 'admin' ? 'admin' : 'user';
  if (!userId) fail(path, 'Brak użytkownika.');
  if (userId === admin.id && role !== 'admin') fail(path, 'Nie możesz odebrać sobie roli administratora.');
  const db1 = await getDb();
  await db1.execute({ sql: 'UPDATE users SET role = ?, updated_at = ? WHERE id = ?', args: [role, nowIso(), userId] });
  revalidatePath(path);
  done(path, role === 'admin' ? 'Nadano uprawnienia administratora.' : 'Odebrano uprawnienia administratora.');
}

export async function adminResetUserPassword(fd: FormData) {
  const path = '/admin/uzytkownicy';
  const admin = await guard(path);
  const userId = str(fd, 'userId');
  const password = String(fd.get('newPassword') ?? '');
  if (!userId) fail(path, 'Brak użytkownika.');
  if (password.length < 10) fail(path, 'Nowe hasło musi mieć co najmniej 10 znaków.');
  if (password.length > 200) fail(path, 'Hasło może mieć maksymalnie 200 znaków.');
  if (password !== password.trim()) fail(path, 'Hasło nie może zaczynać się ani kończyć spacją.');
  const dbPw = await getDb();
  const existsResult = await dbPw.execute({ sql: 'SELECT id FROM users WHERE id = ?', args: [userId] });
  if (!existsResult.rows[0]) fail(path, 'Nie znaleziono użytkownika.');
  const now = nowIso();
  await dbPw.batch(
    [
      { sql: 'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', args: [scryptPassword(password), now, userId] },
      { sql: 'DELETE FROM sessions WHERE user_id = ?', args: [userId] },
      { sql: 'DELETE FROM password_resets WHERE user_id = ?', args: [userId] },
    ],
    'write',
  );
  await logEvent('admin_password_reset', { byAdmin: admin.id }, userId);
  revalidatePath(path);
  done(path, userId === admin.id ? 'Hasło administratora zmienione. Zaloguj się ponownie nowym hasłem.' : 'Hasło użytkownika zostało zmienione. Przekaż mu nowe hasło — poprzednie nie działa, a aktywne sesje wygasły.');
}

export async function adminGrantPlan(fd: FormData) {
  const path = '/admin/uzytkownicy';
  const admin = await guard(path);
  const userId = str(fd, 'userId');
  const planId = str(fd, 'planId');
  const note = str(fd, 'note').slice(0, 300);
  const result = await grantPlanByAdmin({ userId, planId, note, adminId: admin.id });
  if (!result.ok) fail(path, result.error);
  revalidatePath(path);
  revalidatePath('/admin/platnosci');
  const planName = (await getPlan(planId))?.name || planId;
  done(path, `Pakiet ${planName} został nadany ręcznie. Nie jest liczony do przychodu.`);
}

export async function adminUpdatePlan(fd: FormData) {
  const path = '/admin/cennik';
  await guard(path);
  const id = str(fd, 'id');
  const plan = await getPlan(id);
  if (!plan) fail(path, 'Nie znaleziono pakietu.');
  const priceZl = num(fd, 'price', plan.price_grosze / 100);
  if (id !== 'free' && priceZl < 1) fail(path, 'Cena płatnego pakietu musi wynosić co najmniej 1 zł.');
  if (priceZl < 0) fail(path, 'Cena nie może być ujemna.');
  const features = str(fd, 'features').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 20);
  const db2 = await getDb();
  await db2.execute({
    sql: `UPDATE plans SET name = ?, price_grosze = ?, tagline = ?, features_json = ?, complaint_credits = ?, response_credits = ?, appeal_credits = ?, ocr_credits = ?, docx_allowed = ?, pdf_allowed = ?, revisions_per_doc = ?, badge = ?, active = ? WHERE id = ?`,
    args: [
      str(fd, 'name').slice(0, 80) || plan.name,
      Math.round(priceZl * 100),
      str(fd, 'tagline').slice(0, 300),
      JSON.stringify(features),
      Math.max(0, Math.min(99, int(fd, 'complaint_credits'))),
      Math.max(0, Math.min(99, int(fd, 'response_credits'))),
      Math.max(0, Math.min(99, int(fd, 'appeal_credits'))),
      Math.max(0, Math.min(99, int(fd, 'ocr_credits'))),
      bool(fd, 'docx_allowed'),
      bool(fd, 'pdf_allowed'),
      Math.max(0, Math.min(20, int(fd, 'revisions_per_doc'))),
      str(fd, 'badge').slice(0, 40),
      bool(fd, 'active'),
      id,
    ],
  });
  revalidatePath(path);
  revalidatePath('/cennik');
  done(path, `Zapisano pakiet ${id.toUpperCase()}.`);
}

export async function adminUpdateCategory(fd: FormData) {
  const path = '/admin/kategorie';
  await guard(path);
  const id = int(fd, 'id');
  const db3 = await getDb();
  const existingResult = await db3.execute({ sql: 'SELECT id FROM categories WHERE id = ?', args: [id] });
  const existing = existingResult.rows[0];
  if (!existing) fail(path, 'Nie znaleziono kategorii.');
  const daysRaw = str(fd, 'response_days');
  const days = daysRaw === '' ? null : Math.max(1, Math.min(365, parseInt(daysRaw, 10) || 0));
  const verified = bool(fd, 'response_verified') && days !== null ? 1 : 0;
  await db3.execute({
    sql: `UPDATE categories SET name = ?, description = ?, intro = ?, seo_title = ?, seo_description = ?, keywords = ?, response_days = ?, response_note = ?, response_basis = ?, response_verified = ?, sort_order = ?, active = ? WHERE id = ?`,
    args: [
      str(fd, 'name').slice(0, 120),
      str(fd, 'description').slice(0, 600),
      str(fd, 'intro').slice(0, 1500),
      str(fd, 'seo_title').slice(0, 180),
      str(fd, 'seo_description').slice(0, 320),
      str(fd, 'keywords').slice(0, 300),
      days,
      str(fd, 'response_note').slice(0, 800),
      str(fd, 'response_basis').slice(0, 300),
      verified,
      int(fd, 'sort_order'),
      bool(fd, 'active'),
      id,
    ],
  });
  revalidatePath(path);
  done(path, 'Zapisano kategorię. Zmiany są widoczne na stronach kategorii i w generatorze.');
}

export async function adminSaveFaq(fd: FormData) {
  const path = '/admin/tresci';
  await guard(path);
  const id = int(fd, 'id');
  const question = str(fd, 'question').slice(0, 300);
  const answer = str(fd, 'answer').slice(0, 4000);
  const category = str(fd, 'category').slice(0, 60) || 'Ogólne';
  const sortOrder = int(fd, 'sort_order');
  const published = bool(fd, 'published');
  if (question.length < 5 || answer.length < 10) fail(path, 'Pytanie i odpowiedź muszą być dłuższe.');
  const db4 = await getDb();
  if (id > 0) {
    await db4.execute({ sql: 'UPDATE faqs SET question = ?, answer = ?, category = ?, sort_order = ?, published = ? WHERE id = ?', args: [question, answer, category, sortOrder, published, id] });
  } else {
    await db4.execute({ sql: 'INSERT INTO faqs (question, answer, category, sort_order, published) VALUES (?, ?, ?, ?, ?)', args: [question, answer, category, sortOrder, published] });
  }
  revalidatePath(path);
  revalidatePath('/faq');
  done(path, id > 0 ? 'Zapisano pytanie FAQ.' : 'Dodano nowe pytanie FAQ.');
}

export async function adminDeleteFaq(fd: FormData) {
  const path = '/admin/tresci';
  await guard(path);
  const db5 = await getDb();
  await db5.execute({ sql: 'DELETE FROM faqs WHERE id = ?', args: [int(fd, 'id')] });
  revalidatePath(path);
  revalidatePath('/faq');
  done(path, 'Usunięto pytanie FAQ.');
}

export async function adminSaveTestimonial(fd: FormData) {
  const path = '/admin/opinie';
  await guard(path);
  const id = str(fd, 'id');
  const author = str(fd, 'author').slice(0, 80);
  const city = str(fd, 'city').slice(0, 80);
  const content = str(fd, 'content').slice(0, 1200);
  const rating = Math.max(1, Math.min(5, int(fd, 'rating', 5)));
  const approved = bool(fd, 'approved');
  if (author.length < 2 || content.length < 20) fail(path, 'Podaj autora i treść opinii (min. 20 znaków).');
  const db6 = await getDb();
  if (id) {
    await db6.execute({ sql: 'UPDATE testimonials SET author = ?, city = ?, content = ?, rating = ?, approved = ? WHERE id = ?', args: [author, city, content, rating, approved, id] });
  } else {
    await db6.execute({ sql: 'INSERT INTO testimonials (id, author, city, content, rating, approved, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', args: [crypto.randomUUID(), author, city, content, rating, approved, nowIso()] });
  }
  revalidatePath(path);
  revalidatePath('/');
  done(path, approved ? 'Opinia zapisana i opublikowana na stronie głównej.' : 'Opinia zapisana jako szkic (niepublikowana).');
}

export async function adminDeleteTestimonial(fd: FormData) {
  const path = '/admin/opinie';
  await guard(path);
  const db7 = await getDb();
  await db7.execute({ sql: 'DELETE FROM testimonials WHERE id = ?', args: [str(fd, 'id')] });
  revalidatePath(path);
  revalidatePath('/');
  done(path, 'Usunięto opinię.');
}

export async function adminUpdateTicket(fd: FormData) {
  const path = '/admin/zgloszenia';
  await guard(path);
  const id = str(fd, 'id');
  const status = ['new', 'in_progress', 'closed'].includes(str(fd, 'status')) ? str(fd, 'status') : 'new';
  const adminNote = str(fd, 'admin_note').slice(0, 2000);
  const db8 = await getDb();
  await db8.execute({ sql: 'UPDATE tickets SET status = ?, admin_note = ? WHERE id = ?', args: [status, adminNote || null, id] });
  revalidatePath(path);
  done(path, 'Zaktualizowano zgłoszenie.');
}

export async function adminDeleteTicket(fd: FormData) {
  const path = '/admin/zgloszenia';
  await guard(path);
  const db9 = await getDb();
  await db9.execute({ sql: 'DELETE FROM tickets WHERE id = ?', args: [str(fd, 'id')] });
  revalidatePath(path);
  done(path, 'Usunięto zgłoszenie.');
}

export async function adminSaveSettings(fd: FormData) {
  const path = '/admin/konfiguracja';
  await guard(path);
  const keys = ['company_name', 'company_address', 'company_nip', 'contact_email', 'contact_phone', 'bank_owner', 'bank_account', 'blik_phone', 'footer_note', 'ai_disclaimer', 'hero_badge', 'hero_title', 'hero_subtitle'];
  const db10 = await getDb();
  for (const key of keys) {
    if (fd.has(key)) {
      await db10.execute({ sql: 'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', args: [key, str(fd, key).slice(0, 2000)] });
    }
  }
  revalidatePath(path);
  revalidatePath('/');
  revalidatePath('/regulamin');
  revalidatePath('/polityka-prywatnosci');
  done(path, 'Zapisano ustawienia treści i danych firmy.');
}

/** Tworzy testowe zamówienie przelewowe na 1 zł (nie liczy się do przychodu). */
export async function adminStartTestTransfer() {
  const path = '/admin/platnosci';
  const admin = await guard(path);
  const plan = await getPlan('premium');
  if (!plan) fail(path, 'Nie znaleziono pakietu testowego.');
  const id = crypto.randomUUID();
  const now = nowIso();
  const db11 = await getDb();
  await db11.execute({
    sql: `INSERT INTO purchases (id, user_id, plan_id, amount_grosze, currency, status, customer_email, source, note, created_at) VALUES (?, ?, ?, 100, 'pln', 'pending', ?, 'test', ?, ?)`,
    args: [id, admin.id, plan.id, admin.email, 'TEST — przelew 1 zł (nie liczy się do przychodu).', now],
  });
  await logEvent('checkout_started', { planId: plan.id, amount: 100, purchaseId: id, transfer: true, test: true }, admin.id);
  revalidatePath(path);
  redirect(`/panel/platnosci/przelew/${id}`);
}

/** Potwierdzenie wpłaty przelewem: aktywuje pakiet i zapisuje datę opłacenia. */
export async function adminConfirmTransfer(fd: FormData) {
  const path = '/admin/platnosci';
  await guard(path);
  const purchaseId = str(fd, 'purchaseId');
  const db12 = await getDb();
  const purchaseResult12 = await db12.execute({ sql: 'SELECT id, plan_id, status, source, note FROM purchases WHERE id = ?', args: [purchaseId] });
  const purchase = purchaseResult12.rows[0] as unknown as
    | { id: string; plan_id: string; status: string; source: string; note: string | null }
    | undefined;
  const isTransfer = purchase?.source === 'transfer';
  const isTestTransfer = purchase?.source === 'test' && (purchase?.note || '').startsWith('TEST — przelew');
  if (!purchase || (!isTransfer && !isTestTransfer)) fail(path, 'Nie znaleziono zamówienia przelewowego.');
  if (purchase.status !== 'pending') fail(path, 'To zamówienie nie oczekuje już na wpłatę.');
  const result = await fulfillPurchase({ purchaseId: purchase.id });
  if (!result.fulfilled) fail(path, 'Nie udało się potwierdzić wpłaty.');
  await db12.execute({ sql: "UPDATE purchases SET note = ? WHERE id = ?", args: ['Wpłata potwierdzona ręcznie przez administratora. ' + nowIso(), purchase.id] });
  await logEvent('purchase_transfer_paid', { planId: purchase.plan_id, purchaseId: purchase.id }, result.purchase?.user_id ?? null);
  revalidatePath(path);
  revalidatePath('/admin');
  done(path, 'Wpłata potwierdzona. Pakiet jest aktywny dla użytkownika.');
}

/** Anulowanie zamówienia przelewowego, które nie zostało opłacone. */
export async function adminCancelTransfer(fd: FormData) {
  const path = '/admin/platnosci';
  await guard(path);
  const purchaseId = str(fd, 'purchaseId');
  const db13 = await getDb();
  const purchaseResult13 = await db13.execute({ sql: 'SELECT id, status, source, note FROM purchases WHERE id = ?', args: [purchaseId] });
  const purchase = purchaseResult13.rows[0] as unknown as
    | { id: string; status: string; source: string; note: string | null }
    | undefined;
  const isTransfer = purchase?.source === 'transfer';
  const isTestTransfer = purchase?.source === 'test' && (purchase?.note || '').startsWith('TEST — przelew');
  if (!purchase || (!isTransfer && !isTestTransfer) || purchase.status !== 'pending') fail(path, 'Nie można anulować tego zamówienia.');
  await db13.execute({ sql: "UPDATE purchases SET status = 'cancelled', note = 'Zamówienie przelewowe anulowane przez administratora.' WHERE id = ?", args: [purchase.id] });
  revalidatePath(path);
  done(path, 'Zamówienie przelewowe anulowane.');
}
