import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { clientIp, isSameOrigin, jsonError, rateLimit } from '@/lib/http';
import { encryptJson, decryptJson } from '@/lib/crypto';
import { getCreditSummary, getDb, logEvent, nowIso, type UploadRow } from '@/lib/db';
import { extractDocumentFromImage, type ExtractedDocument } from '@/lib/generator';
import { UPLOAD_KINDS } from '@/lib/constants';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_BYTES = 6 * 1024 * 1024;
const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': 'image/jpeg',
  'image/jpg': 'image/jpeg',
  'image/png': 'image/png',
  'image/webp': 'image/webp',
};

function looksLikeImage(buffer: Buffer, mime: string): boolean {
  if (mime === 'image/jpeg') return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mime === 'image/png') return buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === 'image/webp') return buffer.length > 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return false;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby zobaczyć pliki.', 401);
  const db = await getDb();
  const uploadResult = await db.execute({ sql: 'SELECT id, document_id, kind, original_name, mime_type, size, extracted_enc, created_at FROM uploads WHERE user_id = ? ORDER BY created_at DESC LIMIT 100', args: [user.id] });
  const rows = uploadResult.rows as unknown as Pick<UploadRow, 'id' | 'document_id' | 'kind' | 'original_name' | 'mime_type' | 'size' | 'extracted_enc' | 'created_at'>[];
  return NextResponse.json({
    ok: true,
    uploads: rows.map((r) => ({
      id: r.id,
      documentId: r.document_id,
      kind: r.kind,
      originalName: r.original_name,
      mimeType: r.mime_type,
      size: r.size,
      extracted: decryptJson<ExtractedDocument | null>(r.extracted_enc, null),
      createdAt: r.created_at,
    })),
  });
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby skorzystać z analizy zdjęć.', 401);
  const limit = rateLimit(`upload:${user.id}`, 12, 10 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele zdjęć w krótkim czasie. Odczekaj chwilę.', 429);

  const credits = await getCreditSummary(user.id);
  if (credits.ocr <= 0) {
    return jsonError('Analiza zdjęć paragonów, umów i gwarancji jest dostępna w pakiecie PRO. Możesz kupić pakiet w cenniku.', 402, {
      code: 'UPGRADE_REQUIRED',
      requiredPlan: 'pro',
    });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError('Nie udało się odczytać przesłanego pliku.', 400);
  }
  const file = form.get('file');
  const kindRaw = String(form.get('kind') || 'other');
  if (!(file instanceof File)) return jsonError('Wybierz zdjęcie do przesłania.', 400);
  if (file.size <= 0) return jsonError('Plik jest pusty.', 400);
  if (file.size > MAX_BYTES) return jsonError('Zdjęcie jest za duże. Maksymalny rozmiar to 6 MB.', 413);
  const mime = ALLOWED_MIME[file.type];
  if (!mime) return jsonError('Dozwolone są wyłącznie zdjęcia w formacie JPG, PNG lub WEBP.', 415);
  const buffer = Buffer.from(await file.arrayBuffer());
  if (!looksLikeImage(buffer, mime)) return jsonError('Plik nie wygląda na poprawne zdjęcie.', 415);

  const kindLabel = UPLOAD_KINDS.find((k) => k.value === kindRaw)?.label ?? 'Inny dokument';
  const dataUrl = `data:${mime};base64,${buffer.toString('base64')}`;
  const extracted = await extractDocumentFromImage({ dataUrl, kindLabel });
  if (!extracted.ok) {
    return jsonError(extracted.error, extracted.notConfigured ? 503 : 502, extracted.notConfigured ? { code: 'AI_NOT_CONFIGURED' } : {});
  }

  const db2 = await getDb();
  const id = randomUUID();
  const now = nowIso();
  let consumed = false;
  const entResult = await db2.execute({ sql: 'SELECT id, ocr_credits FROM entitlements WHERE user_id = ? AND ocr_credits > 0 ORDER BY created_at ASC LIMIT 1', args: [user.id] });
  const ent = entResult.rows[0] as unknown as { id: string; ocr_credits: number } | undefined;
  if (ent) {
    await db2.execute({ sql: 'UPDATE entitlements SET ocr_credits = ocr_credits - 1 WHERE id = ?', args: [ent.id] });
    await db2.execute({
      sql: `INSERT INTO uploads (id, user_id, document_id, kind, original_name, mime_type, size, data_enc, extracted_enc, created_at)
       VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)`,
      args: [id, user.id, kindRaw, file.name.slice(0, 180) || 'zdjecie', mime, buffer.length, dataUrl, encryptJson(extracted.data), now],
    });
    consumed = true;
  }
  if (!consumed) {
    return jsonError('Brak dostępnych analiz dokumentów w Twoim pakiecie. Kup pakiet PRO, aby kontynuować.', 402, { code: 'UPGRADE_REQUIRED' });
  }
  await logEvent('ocr_completed', { kind: kindRaw, model: extracted.model }, user.id);
  const after = await getCreditSummary(user.id);
  return NextResponse.json({
    ok: true,
    upload: {
      id,
      kind: kindRaw,
      originalName: file.name.slice(0, 180) || 'zdjecie',
      size: buffer.length,
      createdAt: now,
      extracted: extracted.data,
    },
    ocrCreditsLeft: after.ocr,
  });
}
