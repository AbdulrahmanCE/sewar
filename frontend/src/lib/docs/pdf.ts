import { appLogo } from "@/lib/logos";
import { BRAND, type DocModel } from "@/lib/docs/model";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

/** Open a print-ready window built from the SAME model as the .docx, so PDF (Save as PDF) matches it. */
export function downloadPdf(m: DocModel) {
  const logo = appLogo("sewar");
  const body = m.blocks.map((b) => {
    if (b.type === "heading") { const n = b.num ? `${esc(b.num)}&nbsp;&nbsp;` : ""; return `<h${b.level}>${n}${esc(b.text)}</h${b.level}>`; }
    if (b.type === "para") return `<p${b.muted ? ' class="muted"' : ""}>${esc(b.text)}</p>`;
    if (b.type === "bullets") return `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
    return `<table><thead><tr>${b.header.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }).join("\n");

  const meta = [m.client, m.version, m.date].filter(Boolean).map(esc).join("&nbsp;&nbsp;·&nbsp;&nbsp;");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(m.fileBase)}</title><style>
    @page { margin: 22mm; }
    body { font-family: Calibri, Arial, sans-serif; color:#0f172a; font-size: 11pt; line-height:1.5; }
    .cover { text-align:center; page-break-after: always; padding-top: 90mm; }
    .cover img { width:120px; height:120px; object-fit:contain; }
    .cover h1 { color:#${BRAND.purple}; font-size:26pt; margin:12px 0 6px; border:0; }
    .cover .meta { color:#64748b; font-size:12pt; }
    h1 { font-size:17pt; border-bottom:2px solid #e2e8f0; padding-bottom:4px; margin:18px 0 8px; }
    h2 { font-size:14pt; margin:14px 0 6px; } h3 { font-size:12pt; margin:12px 0 4px; }
    p.muted { color:#64748b; } ul { margin:6px 0 10px 18px; }
    table { width:100%; border-collapse:collapse; margin:10px 0 14px; font-size:10pt; }
    th,td { border:1px solid #cbd5e1; padding:6px 8px; text-align:start; vertical-align:top; }
    th { background:#${BRAND.header}; font-weight:bold; }
  </style></head><body>
    <div class="cover">${logo ? `<img src="${logo}"/>` : ""}<h1>${esc(m.title)}</h1><div class="meta">${meta}</div></div>
    ${body}
  </body></html>`;

  const w = window.open("", "_blank");
  if (!w) return;
  w.document.open(); w.document.write(html); w.document.close();
  w.focus();
  // Give images a tick to load, then print.
  setTimeout(() => w.print(), 350);
}
