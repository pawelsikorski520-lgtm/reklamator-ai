import 'server-only';
import path from 'node:path';
import PDFDocument from 'pdfkit';

const SECTION_HEADERS = [
  'DOTYCZY:',
  'ŻĄDANIE KONSUMENTA',
  'PODSTAWA PRAWNA',
  'ZAŁĄCZNIKI',
  'Szanowni Państwo,',
  'Z poważaniem,',
  'Adresat:',
];

function isHeader(block: string): boolean {
  const t = block.trim();
  return SECTION_HEADERS.some((h) => t === h || t.startsWith(h));
}

/**
 * Renderuje treść pisma do PDF z osadzonymi fontami DejaVu (pełna obsługa polskich znaków).
 */
export function generatePdfBuffer(contentText: string, options: { title?: string; subtitle?: string; images?: { dataUrl: string; label: string }[] } = {}): Promise<Buffer> {
  const regular = path.join(process.cwd(), 'public', 'fonts', 'DejaVuSans.ttf');
  const bold = path.join(process.cwd(), 'public', 'fonts', 'DejaVuSans-Bold.ttf');

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 58, bottom: 64, left: 62, right: 62 },
        bufferPages: true,
        info: {
          Title: options.title || 'Dokument konsumencki',
          Author: 'Reklamator AI',
          Subject: options.subtitle || 'Pismo wygenerowane w Reklamator AI',
          Creator: 'Reklamator AI',
        },
      });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.registerFont('DejaVu', regular);
      doc.registerFont('DejaVu-Bold', bold);

      const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      const blocks = contentText.replace(/\r\n/g, '\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

      blocks.forEach((block, index) => {
        const header = isHeader(block);
        const isClosing = /^Z poważaniem,/i.test(block) || block.startsWith('____') || /^\(.+\)$/.test(block);
        const isSignatureLine = /^_{5,}$/.test(block);
        const isList = block.startsWith('- ');
        const isNumbered = /^\d+\.\s/.test(block);

        if (index > 0) doc.moveDown(header ? 0.85 : 0.55);

        if (isSignatureLine) {
          doc.moveDown(1.6);
          doc.font('DejaVu').fontSize(10.5).fillColor('#111827').text(block, { width: contentWidth });
          return;
        }
        if (header && !/^DOTYCZY:/i.test(block) && !/^Adresat:/i.test(block)) {
          doc.font('DejaVu-Bold').fontSize(10.8).fillColor('#0b1b2e').text(block, { width: contentWidth, lineGap: 2 });
          return;
        }
        if (/^DOTYCZY:/i.test(block)) {
          doc.font('DejaVu-Bold').fontSize(11).fillColor('#0b1b2e').text(block, { width: contentWidth, lineGap: 2 });
          return;
        }
        if (isClosing) {
          doc.font('DejaVu').fontSize(10.5).fillColor('#111827').text(block, { width: contentWidth, lineGap: 2 });
          return;
        }
        if (isList || isNumbered) {
          doc.font('DejaVu').fontSize(9.6).fillColor('#1f2937').text(block, { width: contentWidth, lineGap: 2.2, indent: 8 });
          return;
        }
        const isShortLine = block.length < 60 && !/[.:]$/.test(block) && block.split('\n').length > 1;
        if (isShortLine) {
          doc.font('DejaVu').fontSize(10.5).fillColor('#111827').text(block, { width: contentWidth, lineGap: 2 });
          return;
        }
        doc
          .font('DejaVu')
          .fontSize(10.5)
          .fillColor('#111827')
          .text(block.replace(/\n/g, ' '), { width: contentWidth, lineGap: 3.2, align: 'left' });
      });

      // Załączniki graficzne na końcu pisma.
      const images = options.images || [];
      images.forEach((img, index) => {
        doc.addPage();
        doc.font('DejaVu-Bold').fontSize(11).fillColor('#0b1b2e').text(`Załącznik nr ${index + 1}`, { width: contentWidth, lineGap: 2 });
        doc.moveDown(0.2);
        doc.font('DejaVu').fontSize(9.6).fillColor('#1f2937').text(img.label, { width: contentWidth, lineGap: 2 });
        doc.moveDown(0.6);
        const match = /^data:([^;]+);base64,(.+)$/.exec(img.dataUrl || '');
        const isRaster = Boolean(match && /jpeg|jpg|png/i.test(match[1] || ''));
        if (match && isRaster) {
          try {
            const buffer = Buffer.from(match[2], 'base64');
            const top = doc.y;
            const maxH = doc.page.height - doc.page.margins.bottom - top - 18;
            doc.image(buffer, doc.page.margins.left, top, { fit: [contentWidth, Math.max(140, maxH)], align: 'center', valign: 'center' });
          } catch {
            doc.font('DejaVu').fontSize(9.5).fillColor('#1f2937').text('Nie udało się osadzić tego zdjęcia w PDF. Otwórz je w panelu.', { width: contentWidth });
          }
        } else {
          doc.font('DejaVu').fontSize(9.5).fillColor('#1f2937').text('Tego zdjęcia nie można osadzić w PDF (format WEBP). Otwórz je w panelu.', { width: contentWidth });
        }
      });

      // Stopka na każdej stronie.
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i += 1) {
        doc.switchToPage(i);
        const footerY = doc.page.height - 40;
        doc
          .font('DejaVu')
          .fontSize(7.6)
          .fillColor('#7b8794')
          .text('Dokument przygotowany w Reklamator AI — narzędziu wspierającym, które nie gwarantuje wyniku sprawy.', doc.page.margins.left, footerY, {
            width: contentWidth - 60,
            lineBreak: false,
            ellipsis: true,
          });
        doc.text(`Strona ${i + 1} z ${range.count}`, doc.page.margins.left, footerY, {
          width: contentWidth,
          align: 'right',
          lineBreak: false,
        });
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
