import { getCurrentUser } from '@/lib/auth';
import { getDocument, logEvent } from '@/lib/db';
import { decryptText } from '@/lib/crypto';
import { jsonError } from '@/lib/http';
import { generatePdfBuffer } from '@/lib/pdf';
import { generateDocxBuffer } from '@/lib/docx';
import { safeFileName } from '@/lib/format';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby pobrać dokument.', 401);
  const { id } = await ctx.params;
  const doc = await getDocument(id);
  if (!doc || doc.user_id !== user.id) return jsonError('Nie znaleziono dokumentu.', 404);

  const url = new URL(req.url);
  const format = url.searchParams.get('format') === 'docx' ? 'docx' : 'pdf';
  if (format === 'pdf' && !doc.pdf_allowed) {
    return jsonError('Pobieranie PDF nie jest dostępne dla tego dokumentu.', 403, { code: 'UPGRADE_REQUIRED' });
  }
  if (format === 'docx' && !doc.docx_allowed) {
    return jsonError('Pobieranie DOCX jest dostępne w pakietach PREMIUM i PRO. W pakiecie STANDARD możesz pobrać PDF i skopiować treść.', 403, {
      code: 'UPGRADE_REQUIRED',
      requiredPlan: 'premium',
    });
  }

  const content = decryptText(doc.content_enc);
  const base = safeFileName(doc.title);
  const asciiName = `${base}.${format}`;
  try {
    if (format === 'pdf') {
      const buffer = await generatePdfBuffer(content, { title: doc.title });
      await logEvent('document_downloaded', { format: 'pdf', type: doc.document_type }, user.id);
      return new Response(new Uint8Array(buffer), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(asciiName)}`,
          'Cache-Control': 'no-store',
          'Content-Length': String(buffer.length),
        },
      });
    }
    const buffer = await generateDocxBuffer(content, doc.title);
    await logEvent('document_downloaded', { format: 'docx', type: doc.document_type }, user.id);
    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(asciiName)}`,
        'Cache-Control': 'no-store',
        'Content-Length': String(buffer.length),
      },
    });
  } catch (error) {
    console.error('Błąd generowania pliku:', error);
    return jsonError('Nie udało się przygotować pliku. Spróbuj ponownie.', 500);
  }
}
