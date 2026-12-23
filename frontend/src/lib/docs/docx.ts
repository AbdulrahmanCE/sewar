import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle, ImageRun, ShadingType,
} from "docx";
import { appLogo } from "@/lib/logos";
import { BRAND, type DocModel, type DocBlock } from "@/lib/docs/model";

const HEADING = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 } as const;

function blockToDocx(b: DocBlock): (Paragraph | Table)[] {
  if (b.type === "heading") {
    return [new Paragraph({ heading: HEADING[b.level], spacing: { before: 200, after: 80 },
      children: [new TextRun({ text: b.num ? `${b.num}  ${b.text}` : b.text })] })];
  }
  if (b.type === "para") return [new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: b.text, color: b.muted ? "64748B" : undefined })] })];
  if (b.type === "bullets") return b.items.map((it) => new Paragraph({ bullet: { level: 0 }, children: [new TextRun(it)] }));
  // table
  const border = { style: BorderStyle.SINGLE, size: 2, color: "CBD5E1" };
  const borders = { top: border, bottom: border, left: border, right: border };
  const headerRow = new TableRow({ tableHeader: true, children: b.header.map((h) => new TableCell({
    shading: { type: ShadingType.CLEAR, color: "auto", fill: BRAND.header }, borders, margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })],
  })) });
  const rows = b.rows.map((r) => new TableRow({ children: r.map((c) => new TableCell({
    borders, margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [new Paragraph({ children: [new TextRun(c)] })],
  })) }));
  return [new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [headerRow, ...rows] })];
}

async function coverParagraphs(m: DocModel): Promise<Paragraph[]> {
  const out: Paragraph[] = [];
  try {
    const url = appLogo("sewar");
    if (url) {
      const buf = await (await fetch(url)).arrayBuffer();
      out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1200, after: 200 },
        children: [new ImageRun({ data: buf, transformation: { width: 120, height: 120 } })] }));
    }
  } catch { /* logo optional */ }
  out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new TextRun({ text: m.title, bold: true, size: 40, color: BRAND.purple })] }));
  const meta = [m.client, m.version, m.date].filter(Boolean).join("  ·  ");
  out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400 }, children: [new TextRun({ text: meta, color: "64748B", size: 22 })] }));
  out.push(new Paragraph({ pageBreakBefore: true, children: [] }));
  return out;
}

/** Build and download a real .docx (opens cleanly in Word / Google Docs) from the model. */
export async function downloadDocx(m: DocModel) {
  const cover = await coverParagraphs(m);
  const body = m.blocks.flatMap(blockToDocx);
  const doc = new Document({
    creator: "SolvFast", title: m.title,
    styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
    sections: [{ children: [...cover, ...body] }],
  });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `${m.fileBase}.docx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
