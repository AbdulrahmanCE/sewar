import { jsPDF } from "jspdf";

export interface PdfLine { label: string; value: string }
/** Generate + download a simple one-page PDF (offer or receipt) with the client's logo, items and totals. */
export function makePdf(opts: { title: string; subtitle?: string; logo?: string; sections: { heading?: string; lines: PdfLine[] }[]; totals: PdfLine[]; filename: string }) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 48; let y = 56;

  if (opts.logo) { try { doc.addImage(opts.logo, "PNG", W - M - 48, y - 12, 48, 48); } catch { /* ignore bad image */ } }
  doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.text("SolvFast", M, y);
  doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(120);
  y += 22; doc.text(opts.title, M, y);
  if (opts.subtitle) { y += 16; doc.text(opts.subtitle, M, y); }
  doc.setTextColor(30); y += 26;

  opts.sections.forEach((sec) => {
    if (sec.heading) { doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text(sec.heading, M, y); y += 18; }
    doc.setFont("helvetica", "normal"); doc.setFontSize(11);
    sec.lines.forEach((l) => {
      doc.setTextColor(90); doc.text(l.label, M, y);
      doc.setTextColor(30); doc.text(l.value, W - M, y, { align: "right" });
      y += 18;
      if (y > 760) { doc.addPage(); y = 56; }
    });
    y += 8;
  });

  doc.setDrawColor(210); doc.line(M, y, W - M, y); y += 20;
  opts.totals.forEach((l, i) => {
    const bold = i === opts.totals.length - 1;
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(bold ? 13 : 11);
    doc.setTextColor(bold ? 20 : 90); doc.text(l.label, M, y);
    doc.setTextColor(bold ? 20 : 30); doc.text(l.value, W - M, y, { align: "right" });
    y += bold ? 22 : 18;
  });

  doc.save(opts.filename);
}
