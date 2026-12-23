/** I9b — the download template for a data module. Columns come from the module's field config (never hardcoded),
 * so a field added in Field Library appears automatically. Sheet 1 = the data; Sheet 2 = "How to fill it". */
import type { ModuleStep, ModField } from "./plan";
import type { XlsxSheet, XlsxCell } from "@/lib/xlsx";
import { downloadXlsx } from "@/lib/xlsx";
import { loc } from "@/lib/format";

type Lang = "ar" | "en";
const L = (ar: string, en: string, lang: Lang) => (lang === "ar" ? ar : en);

/** Allowed values for a choice field, read from its options (module configuration). */
function allowedValues(f: ModField, lang: Lang): string {
  if (f.type === "select" && f.options?.length) return f.options.map((o) => loc(o, lang)).join(" · ");
  return "—";
}
function formatHint(f: ModField, lang: Lang): string {
  switch (f.type) {
    case "date": return L("تاريخ: YYYY-MM-DD", "Date: YYYY-MM-DD", lang);
    case "phone": return L("هاتف: مع رمز الدولة", "Phone: with country code", lang);
    case "email": return L("بريد: name@example.com", "Email: name@example.com", lang);
    case "number": return L("رقم", "Number", lang);
    case "select": return L("قيمة من المسموح بها", "One of the allowed values", lang);
    default: return L("نص", "Text", lang);
  }
}
/** One example value per field, so the example row looks real. */
function example(f: ModField, lang: Lang): string {
  const k = f.key.toLowerCase();
  if (f.type === "select" && f.options?.length) return loc(f.options[0], lang);
  if (f.type === "email") return "jane@example.com";
  if (f.type === "phone") return "+966500000000";
  if (f.type === "date") return "2026-01-15";
  if (f.type === "number") return "10";
  if (k.includes("name")) return L("شركة مثال", "Acme Co.", lang);
  if (k.includes("contact")) return L("جين دو", "Jane Doe", lang);
  return `${loc(f.label, lang)} 1`;
}

/** The two sheets of a module's template. */
export function moduleTemplate(step: ModuleStep, lang: Lang): XlsxSheet[] {
  const fields = step.fields;
  const header: XlsxCell[] = fields.map((f) => ({ v: loc(f.label, lang) + (f.required ? " *" : ""), shaded: !!f.required }));
  const exampleRow: XlsxCell[] = fields.map((f) => ({ v: example(f, lang) }));
  const dataSheet: XlsxSheet = { name: loc(step.label, lang), rows: [header, exampleRow] };

  const yes = L("مطلوب", "Required", lang);
  const no = L("اختياري", "Optional", lang);
  const guideHead: XlsxCell[] = [
    { v: L("الحقل", "Field", lang), shaded: true }, { v: L("مطلوب؟", "Required?", lang), shaded: true },
    { v: L("الصيغة", "Format", lang), shaded: true }, { v: L("القيم المسموح بها", "Allowed values", lang), shaded: true },
  ];
  const guideRows: XlsxCell[][] = fields.map((f) => [
    { v: loc(f.label, lang) }, { v: f.required ? yes : no }, { v: formatHint(f, lang) }, { v: allowedValues(f, lang) },
  ]);
  const guideSheet: XlsxSheet = { name: L("كيفية التعبئة", "How to fill it", lang), rows: [guideHead, ...guideRows] };

  return [dataSheet, guideSheet];
}

export const templateFilename = (step: ModuleStep) => `${step.key}_template.xlsx`;

/** Build + download the module's template (e.g. contacts_template.xlsx). */
export async function downloadModuleTemplate(step: ModuleStep, lang: Lang): Promise<void> {
  await downloadXlsx(templateFilename(step), moduleTemplate(step, lang));
}
