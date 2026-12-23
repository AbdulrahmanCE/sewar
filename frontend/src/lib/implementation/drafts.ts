/**
 * I13 §7.3 — the Senaiy drafts prepared for every SETUP module, derived from the phase-1 answers. Keyed by
 * "app:module". A module not listed here is a DATA module (opens empty with an explanation) or needs no draft.
 * `impl_finish_phase1` materialises these as `senaiy-draft` records so every setup module opens non-empty.
 *
 * Each entry: `{ reason, prepared, bullets?, rows }` — the chat message names the answer it came from (§7.3),
 * and `rows` are the Draft records shown on the screen.
 */
import type { Loc } from "@/data/types";
import type { Phase1Answers } from "@/data/implPhase1";
import { configFor } from "@/data/implPhase1";

const L = (ar: string, en: string): Loc => ({ ar, en });
export type Rows = Record<string, string>[];
export interface DraftSpec { reason: Loc; prepared: Loc; bullets?: Loc[]; rows: Rows }

const rows = (names: string[], extra: (n: string) => Record<string, string> = () => ({})): Rows => names.map((name) => ({ name, ...extra(name) }));

/** The setup-module drafts (travel-tuned; other industries fall back to their config). */
export const DRAFT_SEEDS: Record<string, (a: Phase1Answers) => DraftSpec> = {
  "sayr-studio:org_units": (a) => ({
    reason: L("لديك هذه الأقسام", "you have these departments"), prepared: L("أنشأت هذه الوحدات", "I created these units"),
    rows: rows(a.departments.length ? a.departments : ["Sales", "Operations", "Finance"]),
  }),
  "sayr-studio:positions": (a) => ({
    reason: L("الأدوار التي ذكرتها", "the roles you named"), prepared: L("أضفت هذه المناصب", "I added these positions"),
    rows: Object.entries(a.roles).flatMap(([dept, rs]) => rs.map((r) => ({ name: r, unit: dept }))),
  }),
  "sayr-studio:skills": (a) => ({
    reason: L("خدماتك", "your services"), prepared: L("أضفت هذه المهارات", "I added these skills"),
    rows: rows(a.services.length ? a.services : ["General"]),
  }),
  "sayr-studio:roles": () => ({ reason: L("فريقك", "your team"), prepared: L("أنشأت هذه الأدوار", "I created these roles"), rows: rows(["Agent", "Manager", "Finance"]) }),
  "sayr-studio:role_permissions": () => ({ reason: L("أدوارك", "your roles"), prepared: L("ضبطت صلاحيات آمنة لكل دور", "I set safe permissions for each role"), rows: rows(["Agent → Read/Write own", "Manager → Full", "Finance → Read all"]) }),
  "sayr-studio:user_permissions": () => ({ reason: L("خصوصية البيانات", "data privacy"), prepared: L("جهّزت قيود المستخدمين", "I prepared user restrictions"), rows: rows(["Agents → their own unit only"]) }),
  "sayr-studio:role_profiles": () => ({ reason: L("فريقك", "your team"), prepared: L("أنشأت ملفّات الأدوار", "I created these role profiles"), rows: rows(["Sales Manager", "Support Agent", "Finance"]) }),
  "sayr-studio:teams": (a) => ({ reason: L("أقسامك", "your departments"), prepared: L("أنشأت فريقًا لكل قسم", "I made one team per department"), rows: rows((a.departments.length ? a.departments : ["Sales", "Operations"]).map((d) => `${d} Team`)) }),
  "sayr-studio:field_library": () => ({ reason: L("نوع نشاطك", "your line of work"), prepared: L("جهّزت نموذج طلب التأشيرة", "I prepared your request form"), rows: rows(["Passport number", "Travel date", "Destination", "Number of travellers"]) }),
  "sayr-studio:calendars": () => ({ reason: L("موقعك", "your country"), prepared: L("ضبطت أسبوع العمل والعطلات", "I set your working week and holidays"), rows: rows(["Head office (Sun–Thu 9:00–18:00)"]) }),
  "sayr-studio:channels": (a) => ({ reason: L("القنوات التي اخترتها", "the channels you picked"), prepared: L("جهّزتها للتسجيل", "I set them up — just sign in"), rows: rows((a.channels.length ? a.channels : ["whatsapp"]).map((c) => c), () => ({ status: "Ready to sign in" })) }),
  "sayr-studio:notification_templates": () => ({ reason: L("رحلة طلب العميل", "a customer's request journey"), prepared: L("أنشأت هذه القوالب", "I created these templates"), rows: rows(["Request received", "Status changed", "Visa ready", "Payment received"]) }),
  "sayr-studio:assignment_profile": () => ({ reason: L("أقسامك", "your departments"), prepared: L("جهّزت قواعد الإسناد", "I set up the assignment rules"), rows: rows(["Visa requests → Visas (by skill)", "Leads → Sales"]) }),
  "sayr-studio:workflows": () => ({ reason: L("نوع نشاطك", "your line of work"), prepared: L("جهّزت مسار طلب التأشيرة بخمس مراحل", "I prepared your 5-stage visa workflow"), bullets: [L("استلام ← فحص المستندات ← تقديم ← قرار ← تسليم", "Received → Documents checked → Submitted → Decision → Delivered")], rows: rows(["Visa request"], () => ({ steps: "5" })) }),
  "sayr-studio:playbooks": () => ({ reason: L("طلبات التأشيرة", "visa requests"), prepared: L("أنشأت دليل عمل من ٤ خطوات", "I made a 4-step playbook"), rows: rows(["New visa request"]) }),
  "sayr-studio:surveys": () => ({ reason: L("تجربة العميل", "the customer's experience"), prepared: L("أنشأت استبيانًا بعد التسليم", "I made a post-delivery survey"), rows: rows(["How was your trip?"], () => ({ questions: "3" })) }),
  "sayr-studio:sla_policies": () => ({ reason: L("رغبتك في الردّ السريع", "your fast-reply goal"), prepared: L("ضبطت أهداف مستوى الخدمة", "I set your service-level targets"), rows: rows(["First reply (2 working hours)", "Document check (1 working day)"]) }),
  "sayr-studio:life_cycles": () => ({ reason: L("مسار مبيعاتك", "your sales flow"), prepared: L("جهّزت دورات الحياة", "I prepared your life cycles"), rows: rows(["Lead: New → Contacted → Qualified → Won/Lost", "Deal stages"]) }),
  "sayr-studio:routing": (a) => ({ reason: L("قنواتك", "your channels"), prepared: L("جهّزت قواعد التوجيه", "I set up routing"), rows: rows([`${(a.channels[0] ?? "WhatsApp")} → Sales`, "Email → Customer service"]) }),
  // CRM setup modules
  "crm:configuration": () => ({ reason: L("موقعك", "your country"), prepared: L("ضبطت العملة والضريبة", "I set your currency and tax"), rows: rows(["SAR · VAT 15%"]) }),
  "crm:deal_types": () => ({ reason: L("خدماتك", "your services"), prepared: L("أنشأت أنواع الصفقات", "I created these deal types"), rows: rows(["Corporate travel", "Group trip", "Umrah package"]) }),
  "crm:task_types": () => ({ reason: L("عمل فريقك اليومي", "your team's daily work"), prepared: L("أنشأت أنواع المهام", "I created these task types"), rows: rows(["Call", "WhatsApp follow-up", "Send quote", "Collect documents"]) }),
  "crm:selling_rules": () => ({ reason: L("لحماية هوامشك", "to protect your margins"), prepared: L("أضفت قواعد البيع", "I added selling rules"), rows: rows(["Max discount 10%", "Approval above SAR 20,000"]) }),
  "crm:commission": () => ({ reason: L("تحفيز المبيعات", "to reward sales"), prepared: L("جهّزت العمولة والإحالة", "I set up commission and referral"), rows: rows(["5% for Sales on closed deals", "Referral reward SAR 100"]) }),
  "crm:proposal_templates": () => ({ reason: L("خدماتك", "your services"), prepared: L("أنشأت قوالب العروض", "I created proposal templates"), rows: rows(["Group trip quote", "Corporate travel quote"]) }),
  // Tickets / Services / Omni
  "tickets:categories": () => ({ reason: L("ما يصلك من العملاء", "what comes in from customers"), prepared: L("أنشأت التصنيفات", "I created these categories"), rows: rows(["Visa issue", "Booking change", "Refund", "Complaint"]) }),
  "tickets:task_types": () => ({ reason: L("عمل فريق الدعم", "your support work"), prepared: L("أنشأت أنواع المهام", "I created these task types"), rows: rows(["Call back", "Escalate"]) }),
  "tickets:configuration": () => ({ reason: L("أهداف الدعم", "your support targets"), prepared: L("ضبطت الأولويات وأوقات الردّ", "I set priorities and reply times"), rows: rows(["High · 1h", "Normal · 4h"]) }),
  "services:categories": () => ({ reason: L("خدماتك", "your services"), prepared: L("أنشأت كتالوج الخدمات", "I created your catalogue"), rows: rows(["Visa processing", "Hotel booking", "Group trip", "Umrah package"], () => ({ price: "" })) }),
  "services:configuration": () => ({ reason: L("موقعك", "your country"), prepared: L("ضبطت العملة والضريبة", "I set your currency and tax"), rows: rows(["SAR · VAT 15%"]) }),
  "omni:quick_replies": () => ({ reason: L("ردود فريقك المتكرّرة", "your team's common replies"), prepared: L("أنشأت الردود السريعة", "I created quick replies"), rows: rows(["Greeting", "Documents needed", "Working hours"]) }),
};

/** A module is "data" when it collects the client's real records (contacts, leads, tickets, members …). */
export const DATA_MODULES = new Set<string>([
  "sayr-studio:members",
  "crm:contacts", "crm:organizations", "crm:leads_deals", "crm:activities", "crm:proposals",
  "tickets:tickets", "services:service_requests",
]);
export const isDataModule = (app: string, module: string) => DATA_MODULES.has(`${app}:${module}`);
export const draftSpecFor = (app: string, module: string, a: Phase1Answers): DraftSpec | undefined => DRAFT_SEEDS[`${app}:${module}`]?.(a);

/** Fallback config access so callers needn't import both. */
export { configFor };
