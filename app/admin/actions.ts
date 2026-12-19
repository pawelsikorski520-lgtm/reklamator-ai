'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getDb, getPlan, logEvent, nowIso } from '@/lib/db';
import { fulfillPurchase, grantPlanByAdmin } from '@/lib/payments';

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
  getDb().prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?').run(role, nowIso(), userId);
  revalidatePath(path);
  done(path, role === 'admin' ? 'Nadano uprawnienia administratora.' : 'Odebrano uprawnienia administratora.');
}

export async function adminGrantPlan(fd: FormData) {
  const path = '/admin/uzytkownicy';
  const admin = await guard(path);
  const userId = str(fd, 'userId');
  const planId = str(fd, 'planId');
  const note = str(fd, 'note').slice(0, 300);
  const result = grantPlanByAdmin({ userId, planId, note, adminId: admin.id });
  if (!result.ok) fail(path, result.error);
  revalidatePath(path);
  revalidatePath('/admin/platnosci');
  done(path, `Pakiet ${getPlan(planId)?.name || planId} został nadany ręcznie. Nie jest liczony do przychodu.`);
}

export async function adminUpdatePlan(fd: FormData) {
  const path = '/admin/cennik';
  await guard(path);
  const id = str(fd, 'id');
  const plan = getPlan(id);
  if (!plan) fail(path, 'Nie znaleziono pakietu.');
  const priceZl = num(fd, 'price', plan.price_grosze / 100);
  if (id !== 'free' && priceZl < 1) fail(path, 'Cena płatnego pakietu musi wynosić co najmniej 1 zł.');
  if (priceZl < 0) fail(path, 'Cena nie może być ujemna.');
  const features = str(fd, 'features').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 20);
  getDb()
    .prepare(
      `UPDATE plans SET name = ?, price_grosze = ?, tagline = ?, features_json = ?, complaint_credits = ?, response_credits = ?, appeal_credits = ?, ocr_credits = ?, docx_allowed = ?, pdf_allowed = ?, revisions_per_doc = ?, badge = ?, active = ? WHERE id = ?`,
    )
    .run(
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
    );
  revalidatePath(path);
  revalidatePath('/cennik');
  done(path, `Zapisano pakiet ${id.toUpperCase()}.`);
}

export async function adminUpdateCategory(fd: FormData) {
  const path = '/admin/kategorie';
  await guard(path);
  const id = int(fd, 'id');
  const existing = getDb().prepare('SELECT id FROM categories WHERE id = ?').get(id);
  if (!existing) fail(path, 'Nie znaleziono kategorii.');
  const daysRaw = str(fd, 'response_days');
  const days = daysRaw === '' ? null : Math.max(1, Math.min(365, parseInt(daysRaw, 10) || 0));
  const verified = bool(fd, 'response_verified') && days !== null ? 1 : 0;
  getDb()
    .prepare(
      `UPDATE categories SET name = ?, description = ?, intro = ?, seo_title = ?, seo_description = ?, keywords = ?, response_days = ?, response_note = ?, response_basis = ?, response_verified = ?, sort_order = ?, active = ? WHERE id = ?`,
    )
    .run(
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
    );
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
  const db = getDb();
  if (id > 0) {
    db.prepare('UPDATE faqs SET question = ?, answer = ?, category = ?, sort_order = ?, published = ? WHERE id = ?').run(question, answer, category, sortOrder, published, id);
  } else {
    db.prepare('INSERT INTO faqs (question, answer, category, sort_order, published) VALUES (?, ?, ?, ?, ?)').run(question, answer, category, sortOrder, published);
  }
  revalidatePath(path);
  revalidatePath('/faq');
  done(path, id > 0 ? 'Zapisano pytanie FAQ.' : 'Dodano nowe pytanie FAQ.');
}

export async function adminDeleteFaq(fd: FormData) {
  const path = '/admin/tresci';
  await guard(path);
  getDb().prepare('DELETE FROM faqs WHERE id = ?').run(int(fd, 'id'));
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
  const db = getDb();
  if (id) {
    db.prepare('UPDATE testimonials SET author = ?, city = ?, content = ?, rating = ?, approved = ? WHERE id = ?').run(author, city, content, rating, approved, id);
  } else {
    db.prepare('INSERT INTO testimonials (id, author, city, content, rating, approved, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(crypto.randomUUID(), author, city, content, rating, approved, nowIso());
  }
  revalidatePath(path);
  revalidatePath('/');
  done(path, approved ? 'Opinia zapisana i opublikowana na stronie głównej.' : 'Opinia zapisana jako szkic (niepublikowana).');
}

export async function adminDeleteTestimonial(fd: FormData) {
  const path = '/admin/opinie';
  await guard(path);
  getDb().prepare('DELETE FROM testimonials WHERE id = ?').run(str(fd, 'id'));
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
  getDb().prepare('UPDATE tickets SET status = ?, admin_note = ? WHERE id = ?').run(status, adminNote || null, id);
  revalidatePath(path);
  done(path, 'Zaktualizowano zgłoszenie.');
}

export async function adminDeleteTicket(fd: FormData) {
  const path = '/admin/zgloszenia';
  await guard(path);
  getDb().prepare('DELETE FROM tickets WHERE id = ?').run(str(fd, 'id'));
  revalidatePath(path);
  done(path, 'Usunięto zgłoszenie.');
}

export async function adminSaveSettings(fd: FormData) {
  const path = '/admin/konfiguracja';
  await guard(path);
  const keys = ['company_name', 'company_address', 'company_nip', 'contact_email', 'contact_phone', 'bank_owner', 'bank_account', 'footer_note', 'ai_disclaimer', 'hero_badge', 'hero_title', 'hero_subtitle'];
  const stmt = getDb().prepare('INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  const tx = getDb().transaction(() => {
    for (const key of keys) {
      if (fd.has(key)) stmt.run(key, str(fd, key).slice(0, 2000));
    }
  });
  tx();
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
  const plan = getPlan('premium');
  if (!plan) fail(path, 'Nie znaleziono pakietu testowego.');
  const id = crypto.randomUUID();
  const now = nowIso();
  getDb()
    .prepare(
      `INSERT INTO purchases (id, user_id, plan_id, amount_grosze, currency, status, customer_email, source, note, created_at) VALUES (?, ?, ?, 100, 'pln', 'pending', ?, 'test', ?, ?)`,
    )
    .run(id, admin.id, plan.id, admin.email, 'TEST — przelew 1 zł (nie liczy się do przychodu).', now);
  logEvent('checkout_started', { planId: plan.id, amount: 100, purchaseId: id, transfer: true, test: true }, admin.id);
  revalidatePath(path);
  redirect(`/panel/platnosci/przelew/${id}`);
}

/** Potwierdzenie wpłaty przelewem: aktywuje pakiet i zapisuje datę opłacenia. */
export async function adminConfirmTransfer(fd: FormData) {
  const path = '/admin/platnosci';
  await guard(path);
  const purchaseId = str(fd, 'purchaseId');
  const db = getDb();
  const purchase = db.prepare('SELECT id, plan_id, status, source, note FROM purchases WHERE id = ?').get(purchaseId) as
    | { id: string; plan_id: string; status: string; source: string; note: string | null }
    | undefined;
  const isTransfer = purchase?.source === 'transfer';
  const isTestTransfer = purchase?.source === 'test' && (purchase?.note || '').startsWith('TEST — przelew');
  if (!purchase || (!isTransfer && !isTestTransfer)) fail(path, 'Nie znaleziono zamówienia przelewowego.');
  if (purchase.status !== 'pending') fail(path, 'To zamówienie nie oczekuje już na wpłatę.');
  const result = fulfillPurchase({ purchaseId: purchase.id });
  if (!result.fulfilled) fail(path, 'Nie udało się potwierdzić wpłaty.');
  db.prepare("UPDATE purchases SET note = ? WHERE id = ?").run('Wpłata potwierdzona ręcznie przez administratora. ' + nowIso(), purchase.id);
  logEvent('purchase_transfer_paid', { planId: purchase.plan_id, purchaseId: purchase.id }, result.purchase?.user_id ?? null);
  revalidatePath(path);
  revalidatePath('/admin');
  done(path, 'Wpłata potwierdzona. Pakiet jest aktywny dla użytkownika.');
}

/** Anulowanie zamówienia przelewowego, które nie zostało opłacone. */
export async function adminCancelTransfer(fd: FormData) {
  const path = '/admin/platnosci';
  await guard(path);
  const purchaseId = str(fd, 'purchaseId');
  const db = getDb();
  const purchase = db.prepare('SELECT id, status, source, note FROM purchases WHERE id = ?').get(purchaseId) as
    | { id: string; status: string; source: string; note: string | null }
    | undefined;
  const isTransfer = purchase?.source === 'transfer';
  const isTestTransfer = purchase?.source === 'test' && (purchase?.note || '').startsWith('TEST — przelew');
  if (!purchase || (!isTransfer && !isTestTransfer) || purchase.status !== 'pending') fail(path, 'Nie można anulować tego zamówienia.');
  db.prepare("UPDATE purchases SET status = 'cancelled', note = 'Zamówienie przelewowe anulowane przez administratora.' WHERE id = ?").run(purchase.id);
  revalidatePath(path);
  done(path, 'Zamówienie przelewowe anulowane.');
}
