import crypto from 'node:crypto';

function getEncryptionKey(): Buffer {
  const raw = process.env.DATA_ENCRYPTION_KEY || process.env.AUTH_SECRET;
  if (!raw) {
    throw new Error('Brak DATA_ENCRYPTION_KEY lub AUTH_SECRET w konfiguracji serwera.');
  }
  // Preferowany klucz 32-bajtowy w base64 lub hex. W przeciwnym razie wyprowadzamy klucz z sekretu.
  try {
    if (/^[0-9a-f]{64}$/i.test(raw)) return Buffer.from(raw, 'hex');
    const decoded = Buffer.from(raw, 'base64');
    if (decoded.length === 32) return decoded;
  } catch {
    // poniżej wyprowadzenie z hasha
  }
  return crypto.createHash('sha256').update(`reklamator-ai:data:${raw}`).digest();
}

/** Szyfrowanie AES-256-GCM. Format: v1.<iv>.<tag>.<ciphertext> (base64url). */
export function encryptText(plain: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${enc.toString('base64url')}`;
}

export function decryptText(value: string | null | undefined): string {
  if (!value) return '';
  if (!value.startsWith('v1.')) return value;
  const [, ivB64, tagB64, dataB64] = value.split('.');
  if (!ivB64 || !tagB64 || !dataB64) return '';
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  const dec = Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64url')), decipher.final()]);
  return dec.toString('utf8');
}

export function encryptBuffer(data: Buffer): string {
  return encryptText(data.toString('base64'));
}

export function decryptBuffer(value: string): Buffer {
  return Buffer.from(decryptText(value), 'base64');
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function scryptPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `s1$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [version, saltB64, hashB64] = stored.split('$');
    if (version !== 's1' || !saltB64 || !hashB64) return false;
    const salt = Buffer.from(saltB64, 'base64url');
    const expected = Buffer.from(hashB64, 'base64url');
    const actual = crypto.scryptSync(password, salt, expected.length, { N: 16384, r: 8, p: 1 });
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function encryptJson(value: unknown): string {
  return encryptText(JSON.stringify(value));
}

export function decryptJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(decryptText(value)) as T;
  } catch {
    return fallback;
  }
}
