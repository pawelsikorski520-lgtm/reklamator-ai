import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { randomUUID } from 'node:crypto';
import { getDb, getUserByEmail, getUserById, nowIso, type UserRow } from './db';
import { hashToken, randomToken, scryptPassword, verifyPassword } from './crypto';

export const SESSION_COOKIE = 'reklamator_session';
const SESSION_DAYS = 30;

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  address: string;
  city: string;
  postalCode: string;
  createdAt: string;
}

export function sanitizeUser(user: UserRow): SafeUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    address: user.address,
    city: user.city,
    postalCode: user.postal_code,
    createdAt: user.created_at,
  };
}

export async function createSession(userId: string): Promise<void> {
  const token = randomToken(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const db = await getDb();
  await db.execute({
    sql: 'INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
    args: [hashToken(token), userId, expires.toISOString(), nowIso()],
  });
  // Czyszczenie wygasłych sesji przy okazji logowania.
  await db.execute({ sql: 'DELETE FROM sessions WHERE expires_at < ?', args: [nowIso()] });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.execute({ sql: 'DELETE FROM sessions WHERE id = ?', args: [hashToken(token)] });
  }
  store.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export const getCurrentUser = cache(async (): Promise<SafeUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?`,
    args: [hashToken(token), nowIso()],
  });
  const row = result.rows[0] as unknown as UserRow | undefined;
  return row ? sanitizeUser(row) : null;
});

export async function requireAdmin(): Promise<SafeUser | null> {
  const user = await getCurrentUser();
  return user && user.role === 'admin' ? user : null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 10) return 'Hasło musi mieć co najmniej 10 znaków.';
  if (!/[a-ząćęłńóśźż]/.test(password)) return 'Hasło musi zawierać co najmniej jedną małą literę.';
  if (!/[A-ZĄĆĘŁŃÓŚŹŻ]/.test(password)) return 'Hasło musi zawierać co najmniej jedną wielką literę.';
  if (!/[0-9]/.test(password)) return 'Hasło musi zawierać co najmniej jedną cyfrę.';
  return null;
}

export async function registerUser(input: { email: string; password: string; name: string }): Promise<{ ok: true; user: UserRow } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'Podaj poprawny adres e-mail.' };
  const passwordError = validatePassword(input.password);
  if (passwordError) return { ok: false, error: passwordError };
  const existing = await getUserByEmail(email);
  if (existing) return { ok: false, error: 'Konto z tym adresem e-mail już istnieje. Zaloguj się lub zresetuj hasło.' };
  const now = nowIso();
  const id = randomUUID();
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, 'user', ?, ?)`,
    args: [id, email, scryptPassword(input.password), input.name.trim().slice(0, 120), now, now],
  });
  const user = await getUserById(id);
  if (!user) return { ok: false, error: 'Nie udało się utworzyć konta. Spróbuj ponownie.' };
  return { ok: true, user };
}

export async function authenticateUser(email: string, password: string): Promise<UserRow | null> {
  const user = await getUserByEmail(email);
  if (!user) {
    // Stały koszt obliczeń, aby utrudnić rozpoznawanie istniejących kont.
    verifyPassword(password, 's1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    return null;
  }
  return verifyPassword(password, user.password_hash) ? user : null;
}

export async function createPasswordReset(email: string): Promise<{ token: string; user: UserRow } | null> {
  const user = await getUserByEmail(email);
  if (!user) return null;
  const token = randomToken(32);
  const db = await getDb();
  await db.execute({
    sql: 'INSERT INTO password_resets (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
    args: [randomUUID(), user.id, hashToken(token), new Date(Date.now() + 60 * 60 * 1000).toISOString(), nowIso()],
  });
  return { token, user };
}

export async function resetPasswordWithToken(token: string, newPassword: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const passwordError = validatePassword(newPassword);
  if (passwordError) return { ok: false, error: passwordError };
  const db = await getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?',
    args: [hashToken(token), nowIso()],
  });
  const row = result.rows[0] as unknown as { id: string; user_id: string } | undefined;
  if (!row) return { ok: false, error: 'Link do resetu hasła jest nieprawidłowy lub wygasł. Poproś o nowy.' };
  const now = nowIso();
  await db.batch([
    { sql: 'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', args: [scryptPassword(newPassword), now, row.user_id] },
    { sql: 'UPDATE password_resets SET used_at = ? WHERE id = ?', args: [now, row.id] },
    { sql: 'DELETE FROM sessions WHERE user_id = ?', args: [row.user_id] },
    { sql: 'DELETE FROM password_resets WHERE user_id = ? AND id <> ?', args: [row.user_id, row.id] },
  ], 'write');
  return { ok: true };
}
