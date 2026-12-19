import 'server-only';
import {
  AlignmentType,
  Document,
  Footer,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';

const SECTION_HEADERS = ['DOTYCZY:', 'ŻĄDANIE KONSUMENTA', 'PODSTAWA PRAWNA', 'ZAŁĄCZNIKI', 'Szanowni Państwo,', 'Z poważaniem,', 'Adresat:'];

function isHeader(block: string): boolean {
  const t = block.trim();
  return SECTION_HEADERS.some((h) => t === h || t.startsWith(h));
}

export async function generateDocxBuffer(contentText: string, title: string): Promise<Buffer> {
  const blocks = contentText.replace(/\r\n/g, '\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const paragraphs: Paragraph[] = [];

  blocks.forEach((block) => {
    const header = isHeader(block);
    const isSignature = /^_{5,}$/.test(block) || /^\(.+\)$/.test(block) || /^Z poważaniem,/i.test(block);
    const isList = block.startsWith('- ') || /^\d+\.\s/.test(block);
    if (header) {
      paragraphs.push(
        new Paragraph({
          spacing: { before: 240, after: 100 },
          children: [new TextRun({ text: block.replace(/\n/g, ' '), bold: true, size: 23, color: '0B1B2E', font: 'Calibri' })],
        }),
      );
    } else if (isList) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 70 },
          indent: { left: 360, hanging: 180 },
          children: [new TextRun({ text: block, size: 20, color: '1F2937', font: 'Calibri' })],
        }),
      );
    } else {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 130, line: 300 },
          alignment: isSignature ? AlignmentType.LEFT : AlignmentType.LEFT,
          children: [new TextRun({ text: block.replace(/\n/g, ' '), size: 21, color: '111827', font: 'Calibri' })],
        }),
      );
    }
  });

  const doc = new Document({
    creator: 'Reklamator AI',
    title,
    description: 'Dokument konsumencki przygotowany w Reklamator AI',
    styles: {
      default: {
        document: { run: { font: 'Calibri', size: 21, color: '111827' } },
      },
    },
    sections: [
      {
        properties: {},
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'Dokument przygotowany w Reklamator AI — narzędziu wspierającym, które nie gwarantuje wyniku sprawy.',
                    size: 15,
                    color: '7B8794',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        },
        children: paragraphs,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
