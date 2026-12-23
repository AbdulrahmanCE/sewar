/**
 * Customer-onboarding configuration + calculator (O2). Nothing is hardcoded in the screens — countries,
 * industries, challenges and the pricing rules live here, and the money math reuses the SAME billing.ts
 * calculator the Plan page uses, so the offer matches the workspace the client lands in.
 */
import type { Loc, MarketplaceItem } from "@/data/types";
import { TIERS, MONTHLY, IMPL_RATE_SAR, priceAtTier, packagesAppsMonthly, itemMonthly, tierHours } from "@/lib/billing";

const L = (ar: string, en: string): Loc => ({ ar, en });

// ── Countries (currency · VAT · cities) ───────────────────────────────────
export interface Country { key: string; name: Loc; currency: string; vat: number; cities: Loc[] }
export const COUNTRIES: Country[] = [
  { key: "sa", name: L("السعودية", "Saudi Arabia"), currency: "SAR", vat: 0.15, cities: [L("الرياض", "Riyadh"), L("جدة", "Jeddah"), L("الدمام", "Dammam"), L("مكة", "Makkah"), L("المدينة", "Madinah")] },
  { key: "ae", name: L("الإمارات", "United Arab Emirates"), currency: "AED", vat: 0.05, cities: [L("دبي", "Dubai"), L("أبوظبي", "Abu Dhabi"), L("الشارقة", "Sharjah")] },
  { key: "eg", name: L("مصر", "Egypt"), currency: "EGP", vat: 0.14, cities: [L("القاهرة", "Cairo"), L("الإسكندرية", "Alexandria"), L("الجيزة", "Giza")] },
];
export const countryByKey = (k?: string) => COUNTRIES.find((c) => c.key === k);

// ── Industries → industry package (open ones can reach payment) ────────────
export interface Industry { key: string; name: Loc; shortName?: Loc; pkg: string; open: boolean; icon: string; desc: Loc; aliases?: string[] }
export const INDUSTRIES: Industry[] = [
  { key: "professional", name: L("الخدمات المهنية", "Professional services"), pkg: "mk-servefast", open: true, icon: "briefcase", desc: L("الاستشارات والوكالات والمكاتب.", "Consulting, agencies and offices."), aliases: ["consulting", "accounting", "agency", "office", "استشارات", "محاسبة", "وكالة"] },
  { key: "travel", name: L("السفر والسياحة", "Travel and tourism"), shortName: L("السياحة والسفر", "Travel & tourism"), pkg: "mk-servefast", open: true, icon: "plane", desc: L("وكالات السفر والرحلات والحجوزات.", "Travel agencies, trips and bookings."), aliases: ["travel agency", "travel", "tourism", "tours", "tour", "flights", "visas", "سياحة", "سفر", "طيران", "تأشيرات"] },
  { key: "gov", name: L("مكاتب الخدمات الحكومية", "Government service offices"), shortName: L("خدمات حكومية", "Government services"), pkg: "mk-servefast", open: true, icon: "landmark", desc: L("مكاتب إنجاز المعاملات الحكومية.", "Government transaction offices."), aliases: ["government", "ministry", "municipality", "حكومي", "جهة حكومية", "وزارة", "بلدية"] },
  { key: "hotels", name: L("الفنادق والضيافة", "Hotels and hospitality"), shortName: L("الضيافة", "Hospitality"), pkg: "mk-hotelswave-basic", open: true, icon: "bed", desc: L("الفنادق والمنتجعات والضيافة.", "Hotels, resorts and hospitality."), aliases: ["hotel", "resort", "serviced apartments", "hospitality", "فندق", "ضيافة", "منتجع"] },
  { key: "retail", name: L("التجزئة والتوزيع", "Retail and distribution"), shortName: L("التجزئة والتوزيع", "Retail & distribution"), pkg: "mk-orderfast", open: true, icon: "shopping-bag", desc: L("المتاجر والتوزيع والطلبات.", "Shops, distribution and orders."), aliases: ["shop", "store", "e-commerce", "ecommerce", "wholesale", "retail", "تجزئة", "متجر", "توزيع"] },
  { key: "transport", name: L("النقل واللوجستيات", "Transport and logistics"), shortName: L("النقل واللوجستيات", "Transport & logistics"), pkg: "mk-shipfast", open: true, icon: "truck", desc: L("الشحن والتوصيل والأساطيل.", "Shipping, delivery and fleets."), aliases: ["shipping", "delivery", "freight", "fleet", "logistics", "شحن", "توصيل", "نقل", "لوجستيات"] },
  { key: "healthcare", name: L("الرعاية الصحية", "Healthcare"), pkg: "mk-carefast", open: false, icon: "stethoscope", desc: L("العيادات والمراكز الطبية.", "Clinics and medical centres."), aliases: ["medicine", "medical", "clinic", "hospital", "doctor", "dental", "pharmacy", "طب", "عيادة", "مستشفى", "صيدلية", "طبي"] },
  { key: "education", name: L("التعليم", "Education"), pkg: "mk-learnfast", open: false, icon: "graduation-cap", desc: L("المدارس ومراكز التدريب.", "Schools and training centres."), aliases: ["school", "training", "academy", "university", "college", "تعليم", "تدريب", "مدرسة", "جامعة", "أكاديمية"] },
  { key: "realestate", name: L("العقارات", "Real estate"), pkg: "mk-estatefast", open: false, icon: "building", desc: L("التطوير والإدارة العقارية.", "Development and property management."), aliases: ["property", "properties", "leasing", "brokerage", "real estate", "عقار", "عقارات", "تأجير", "وساطة"] },
  { key: "events", name: L("الفعاليات", "Events"), pkg: "mk-eventfast", open: false, icon: "calendar-heart", desc: L("تنظيم المعارض والفعاليات.", "Exhibitions and event management."), aliases: ["exhibitions", "conferences", "weddings", "event", "فعاليات", "معارض", "مؤتمرات", "أعراس"] },
  { key: "legal", name: L("القانون", "Legal"), pkg: "mk-lawfast", open: false, icon: "scale", desc: L("مكاتب المحاماة والاستشارات.", "Law firms and legal advisory."), aliases: ["law firm", "lawyers", "lawyer", "attorney", "legal", "محاماة", "قانون", "محامي"] },
  { key: "construction", name: L("الإنشاءات", "Construction"), pkg: "mk-constructfast", open: false, icon: "hard-hat", desc: L("المقاولات وإدارة المشاريع.", "Contracting and project management."), aliases: ["contracting", "contractor", "building", "construction", "مقاولات", "بناء", "إنشاءات"] },
  { key: "hajj", name: L("الحج والعمرة", "Hajj and Umrah"), shortName: L("الحج والعمرة", "Hajj & Umrah"), pkg: "mk-hajjfast", open: false, icon: "moon-star", desc: L("خدمات الحجاج والمعتمرين.", "Pilgrim services for Hajj and Umrah."), aliases: ["hajj", "umrah", "pilgrims", "pilgrim", "حج", "عمرة", "حجاج", "معتمرين"] },
];
export const industryByKey = (k?: string) => INDUSTRIES.find((i) => i.key === k);
/** The chip/preview display name (O11 §2) — falls back to the full name. */
export const industryShort = (i?: Industry): Loc | undefined => (i ? (i.shortName ?? i.name) : undefined);

// ── Per-screen message-box placeholder (O6 §2.3) — kept in config, never hardcoded in the screen ──
export const CHAT_PLACEHOLDER: Record<string, Loc> = {
  company: L("أو أخبر سيناي بما تعمله شركتك…", "Or tell Senaiy what your company does…"),
  location: L("أو أخبر سيناي بمقرّك…", "Or tell Senaiy where you're based…"),
  users: L("أو أخبر سيناي بحجم فريقك…", "Or tell Senaiy how big your team is…"),
  agents_intro: L("أو أخبر سيناي بما تودّ المساعدة فيه…", "Or tell Senaiy what you'd like help with…"),
  agents_choose: L("أو أخبر سيناي بالعمل الذي تريد وكلاء له…", "Or tell Senaiy which work you want agents for…"),
};
// The package label shown under the industry answer ("That's ServeFast, built for service companies.")
export const PKG_NAME: Record<string, Loc> = {
  "mk-servefast": L("سيرفَست", "ServeFast"), "mk-hotelswave-basic": L("هوتيلزويف", "HotelsWave"),
  "mk-orderfast": L("أوردرفَست", "OrderFast"), "mk-shipfast": L("شيبفَست", "ShipFast"),
  "mk-carefast": L("كيرفَست", "CareFast"), "mk-learnfast": L("ليرنفَست", "LearnFast"),
  "mk-estatefast": L("استيتفَست", "EstateFast"), "mk-eventfast": L("ايفنتفَست", "EventFast"),
  "mk-lawfast": L("لوفَست", "LawFast"), "mk-constructfast": L("كونستركتفَست", "ConstructFast"),
  "mk-hajjfast": L("حجفَست", "HajjFast"),
};

// ── Company size chips → tier ──────────────────────────────────────────────
export const SIZE_CHIPS = TIERS.map((t) => ({ tier: t.n, min: t.min, max: t.max }));
export const tierForUsers = (users: number): number => {
  const t = TIERS.find((x) => users >= x.min && users <= x.max);
  return t ? t.n : (users > 300 ? 7 : 1);
};
export const sizeLabel = (tier: number): Loc => {
  if (tier >= 7) return L("أكثر من 300 مستخدم", "More than 300 users");
  const t = TIERS[tier - 1];
  return L(`${t.min}–${t.max} مستخدم`, `${t.min}–${t.max} users`);
};

export const CUSTOMERS_CHIPS = [
  { key: "u500", label: L("أقل من 500", "Under 500") },
  { key: "500_2000", label: L("500–2,000", "500–2,000") },
  { key: "2000_5000", label: L("2,000–5,000", "2,000–5,000") },
  { key: "o5000", label: L("أكثر من 5,000", "Over 5,000") },
];
// The customers value is stored as a number; map it to its range label (handles the old chip-key form too).
export function customersLabel(value?: string): Loc | undefined {
  if (!value) return undefined;
  const byKey = CUSTOMERS_CHIPS.find((c) => c.key === value); if (byKey) return byKey.label;
  const n = Number(value); if (!Number.isFinite(n)) return undefined;
  return n > 5000 ? CUSTOMERS_CHIPS[3].label : n >= 2000 ? CUSTOMERS_CHIPS[2].label : n >= 500 ? CUSTOMERS_CHIPS[1].label : CUSTOMERS_CHIPS[0].label;
}

// ── Challenges → what they recommend (§6.4) ────────────────────────────────
// `rec` is a core app inside the industry package (ca-*) or an extra marketplace item (mk-*).
export interface Challenge { id: string; area: Loc; title: Loc; rec: string; clarify?: { id: string; q: Loc; chips: Loc[] } }
export const CHALLENGES: Challenge[] = [
  { id: "msgs", area: L("العملاء", "Customers"), title: L("رسائل العملاء مبعثرة بين واتساب والبريد والمكالمات", "Customer messages are scattered across WhatsApp, email and calls"), rec: "ca-omni", clarify: { id: "channels", q: L("ما القنوات التي يستخدمها عملاؤك أكثر؟", "Which channels do customers use most?"), chips: [L("واتساب", "WhatsApp"), L("إنستغرام", "Instagram"), L("البريد", "Email"), L("الهاتف", "Phone")] } },
  { id: "lost", area: L("العملاء", "Customers"), title: L("الطلبات تضيع أو بلا مسؤول واضح", "Requests get lost or have no clear owner"), rec: "ca-ticket" },
  { id: "late", area: L("العملاء", "Customers"), title: L("لا نعرف متى يتأخّر الطلب", "We don't know when a request is late"), rec: "ca-service", clarify: { id: "promise", q: L("هل تعِد العملاء بوقت استجابة؟", "Do you promise customers a response time?"), chips: [L("نعم", "Yes"), L("لا", "No")] } },
  { id: "inconsistent_service", area: L("العملاء", "Customers"), title: L("كل خدمة تُقدَّم بطريقة مختلفة في كل مرة", "Each service is delivered differently every time"), rec: "ca-service" },
  { id: "deadline", area: L("العملاء", "Customers"), title: L("طلبات التأشيرات والحجوزات بلا موعد نهائي واضح", "Visa and booking requests have no clear deadline"), rec: "ca-ticket" },
  { id: "leads", area: L("المبيعات", "Sales"), title: L("نفقد متابعة العملاء المحتملين", "We lose track of leads and follow-ups"), rec: "ca-crm" },
  { id: "quotes", area: L("المبيعات", "Sales"), title: L("إعداد واعتماد عروض الأسعار يستغرق وقتًا طويلًا", "Preparing and approving quotations takes too long"), rec: "mk-quotation" },
  { id: "contracts", area: L("المبيعات", "Sales"), title: L("العقود تتجدّد أو تنتهي دون أن ننتبه", "Contracts renew or expire without us noticing"), rec: "mk-contracts" },
  { id: "posts", area: L("التسويق", "Marketing"), title: L("منشوراتنا وحملاتنا غير مخطّطة وغير متّسقة", "Our posts and campaigns are unplanned and inconsistent"), rec: "mk-sada", clarify: { id: "publish_where", q: L("أين تنشر اليوم؟", "Where do you publish today?"), chips: [L("إنستغرام", "Instagram"), L("لينكدإن", "LinkedIn"), L("إكس", "X"), L("الموقع", "Website")] } },
  { id: "kpis", area: L("الإدارة", "Management"), title: L("لا نرى مؤشّراتنا دون إعداد تقارير يدويًا", "We can't see our KPIs without building reports by hand"), rec: "mk-saqr" },
  { id: "meetings", area: L("الإدارة", "Management"), title: L("قرارات الاجتماعات لا يُتابَع تنفيذها", "Decisions from meetings aren't followed up"), rec: "mk-saqr" },
  { id: "audits", area: L("الامتثال", "Compliance"), title: L("التدقيق والاعتماد يستغرقان أسابيع للتحضير", "Audits and accreditation take weeks to prepare"), rec: "mk-complai", clarify: { id: "framework", q: L("ما الإطار الذي تُقيَّم عليه؟", "Which framework are you assessed against?"), chips: [L("آيزو", "ISO"), L("نيوم/الهيئة", "Regulator"), L("أخرى", "Other")] } },
  { id: "journey", area: L("التجربة", "Experience"), title: L("لا نعرف أين يتعثّر العملاء في رحلتهم", "We don't know where customers struggle in their journey"), rec: "mk-rihla" },
  { id: "ideas", area: L("الابتكار", "Innovation"), title: L("أفكار الموظّفين لا تتحوّل إلى مشاريع", "Employees' ideas never become projects"), rec: "mk-sabq" },
  { id: "hr", area: L("الإدارة الخلفية", "Back office"), title: L("ملفّات الموظّفين والإجازات والحضور على جداول", "Employee files, leave and attendance are on spreadsheets"), rec: "mk-hr" },
  { id: "payroll", area: L("الإدارة الخلفية", "Back office"), title: L("الرواتب تُحسب يدويًا", "Payroll is calculated by hand"), rec: "mk-payroll" },
  { id: "inventory", area: L("الإدارة الخلفية", "Back office"), title: L("المخزون والمشتريات غير مرتبطة بما نبيع", "Stock and purchases aren't linked to what we sell"), rec: "mk-inventory" },
  { id: "invoices", area: L("الإدارة الخلفية", "Back office"), title: L("الفواتير غير مرتبطة بالخدمة التي أنتجتها", "Invoices aren't linked to the service that produced them"), rec: "mk-accounting" },
];
export const challengeById = (id: string) => CHALLENGES.find((c) => c.id === id);
// Per-challenge icon (Lucide name) + the AI agent it suggests (semantic key → real id resolved in startApi).
export const CHALLENGE_ICON: Record<string, string> = {
  msgs: "messages-square", lost: "inbox", late: "clock", inconsistent_service: "repeat", deadline: "calendar-clock",
  leads: "user-plus", quotes: "file-text", contracts: "file-signature", posts: "megaphone", kpis: "bar-chart-3",
  meetings: "list-checks", audits: "shield-check", journey: "route", ideas: "lightbulb", hr: "users", payroll: "wallet",
  inventory: "package", invoices: "receipt",
};
// One short line per challenge card (what it means).
export const CHALLENGE_DESC: Record<string, Loc> = {
  msgs: L("رسائل من كل مكان دون صندوق واحد.", "Messages everywhere, no single inbox."),
  lost: L("لا أحد مسؤول عن الطلب.", "No one owns the request."),
  late: L("لا تنبيه قبل تجاوز الوقت.", "No alert before time runs out."),
  inconsistent_service: L("لا خطوات موحّدة للخدمة.", "No standard steps for a service."),
  deadline: L("طلبات دون موعد نهائي واضح.", "Requests with no clear deadline."),
  leads: L("فرص بيع تضيع دون متابعة.", "Sales leads slip without follow-up."),
  quotes: L("عروض بطيئة الإعداد والاعتماد.", "Quotes slow to prepare and approve."),
  contracts: L("تجديدات تفوتنا دون تنبيه.", "Renewals pass without warning."),
  posts: L("نشر غير منتظم على القنوات.", "Posting is irregular across channels."),
  kpis: L("مؤشرات تُجمع يدويًا كل مرة.", "KPIs gathered by hand each time."),
  meetings: L("قرارات بلا متابعة تنفيذ.", "Decisions with no follow-through."),
  audits: L("تحضير تدقيق يستغرق أسابيع.", "Audit prep takes weeks."),
  journey: L("نقاط تعثّر غير مرئية.", "Blind spots in the journey."),
  ideas: L("أفكار تضيع دون تحويلها لمشاريع.", "Ideas lost before becoming projects."),
  hr: L("ملفات موظفين على جداول.", "Staff files on spreadsheets."),
  payroll: L("رواتب تُحسب يدويًا.", "Payroll done by hand."),
  inventory: L("مخزون غير مرتبط بالمبيعات.", "Stock not linked to sales."),
  invoices: L("فواتير غير مرتبطة بالخدمة.", "Invoices not tied to the service."),
};
export const CHALLENGE_AGENT: Record<string, string> = {
  msgs: "customer_service", lost: "ops", late: "ops", inconsistent_service: "ops", deadline: "ops",
  leads: "sales", quotes: "sales", contracts: "sales",
};
// Category tabs (keyed by the English area label) + their colour.
export const CATEGORIES: { key: string; label: Loc; color: string }[] = [
  { key: "Customers", label: L("العملاء", "Customers"), color: "#25D0FE" },
  { key: "Sales", label: L("المبيعات", "Sales"), color: "#11BF9D" },
  { key: "Marketing", label: L("التسويق", "Marketing"), color: "#FE4E18" },
  { key: "Management", label: L("الإدارة", "Management"), color: "#512195" },
  { key: "Compliance", label: L("الامتثال", "Compliance"), color: "#0A84FF" },
  { key: "Experience", label: L("التجربة", "Experience"), color: "#F59E0B" },
  { key: "Innovation", label: L("الابتكار", "Innovation"), color: "#EC4899" },
  { key: "Back office", label: L("الإدارة الخلفية", "Back office"), color: "#64748B" },
];
export const categoryColor = (areaEn: string): string => CATEGORIES.find((c) => c.key === areaEn)?.color ?? "#512195";

// ── Integrations the client can pick (O4 §3.1) — grouped, each with a real-ish mark + one line ───
export type ConnLevel = "simple" | "medium" | "advanced" | "complex" | "very_complex";
export const CONN_LEVEL_LABEL: Record<ConnLevel, Loc> = {
  simple: L("بسيط", "Simple"), medium: L("متوسط", "Medium"), advanced: L("متقدم", "Advanced"), complex: L("معقّد", "Complex"), very_complex: L("معقّد جدًا", "Very complex"),
};
export type ConnCategory = "payments" | "messaging" | "email" | "calendar" | "accounting" | "government" | "other";
export const CONN_CATEGORIES: { key: ConnCategory; label: Loc }[] = [
  { key: "payments", label: L("المدفوعات", "Payments") }, { key: "messaging", label: L("المراسلة", "Messaging") },
  { key: "email", label: L("البريد", "Email") }, { key: "calendar", label: L("التقويم", "Calendar") },
  { key: "accounting", label: L("المحاسبة", "Accounting") }, { key: "government", label: L("حكومي", "Government") },
  { key: "other", label: L("أخرى", "Other") },
];
export interface Connection { id: string; name: string; level: ConnLevel; category: ConnCategory; mark: string; desc: Loc }
export const CONNECTIONS: Connection[] = [
  { id: "stripe", name: "Stripe", level: "medium", category: "payments", mark: "dl-stripe", desc: L("مدفوعات البطاقات", "Take card payments") },
  { id: "hyperpay", name: "HyperPay", level: "medium", category: "payments", mark: "dl-hyperpay", desc: L("مدفوعات الخليج", "Gulf card payments") },
  { id: "paymob", name: "Paymob", level: "medium", category: "payments", mark: "dl-paymob", desc: L("مدفوعات مصر", "Egypt payments") },
  { id: "tap", name: "Tap", level: "medium", category: "payments", mark: "dl-tap", desc: L("مدفوعات الخليج", "Gulf payments") },
  { id: "whatsapp", name: "WhatsApp Business", level: "medium", category: "messaging", mark: "dl-whatsapp", desc: L("رسائل واتساب للأعمال", "WhatsApp Business messages") },
  { id: "twilio", name: "Twilio", level: "simple", category: "messaging", mark: "dl-twilio", desc: L("رسائل SMS ومكالمات", "SMS and calls") },
  { id: "telegram", name: "Telegram", level: "simple", category: "messaging", mark: "dl-telegram", desc: L("رسائل تيليجرام", "Telegram messages") },
  { id: "mailchimp", name: "Mailchimp", level: "simple", category: "email", mark: "dl-mailchimp", desc: L("حملات بريدية", "Email campaigns") },
  { id: "ms365", name: "Microsoft 365", level: "advanced", category: "email", mark: "dl-ms365", desc: L("بريد مايكروسوفت 365", "Microsoft 365 mail") },
  { id: "gmail", name: "Gmail", level: "simple", category: "email", mark: "dl-gmail", desc: L("بريد Gmail", "Gmail") },
  { id: "gcal", name: "Google Calendar", level: "medium", category: "calendar", mark: "dl-gcal", desc: L("تقويم Google", "Google Calendar") },
  { id: "outlook", name: "Outlook Calendar", level: "medium", category: "calendar", mark: "dl-outlook", desc: L("تقويم Outlook", "Outlook calendar") },
  { id: "zoho", name: "Zoho Books", level: "advanced", category: "accounting", mark: "dl-zoho", desc: L("محاسبة Zoho Books", "Zoho Books accounting") },
  { id: "quickbooks", name: "QuickBooks", level: "advanced", category: "accounting", mark: "dl-quickbooks", desc: L("محاسبة QuickBooks", "QuickBooks accounting") },
  { id: "xero", name: "Xero", level: "advanced", category: "accounting", mark: "dl-xero", desc: L("محاسبة Xero", "Xero accounting") },
  { id: "nafath", name: "Nafath", level: "complex", category: "government", mark: "dl-nafath", desc: L("الدخول الوطني نفاذ", "Nafath national login") },
  { id: "absher", name: "Absher", level: "complex", category: "government", mark: "dl-absher", desc: L("خدمات أبشر", "Absher services") },
  { id: "slack", name: "Slack", level: "simple", category: "other", mark: "dl-slack", desc: L("تنبيهات Slack", "Slack notifications") },
  { id: "hubspot", name: "HubSpot", level: "advanced", category: "other", mark: "dl-hubspot", desc: L("إدارة علاقات HubSpot", "HubSpot CRM") },
  { id: "salesforce", name: "Salesforce", level: "very_complex", category: "other", mark: "dl-salesforce", desc: L("منصة Salesforce", "Salesforce platform") },
];
export const connectionById = (id: string) => CONNECTIONS.find((c) => c.id === id);
// Systems the client types in ("not listed") — assessed later, no price.
export const CUSTOM_CONN_PREFIX = "custom:";
// Each industry's six "first" challenges (the rest sit behind "Show more challenges").
export const INDUSTRY_FIRST: Record<string, string[]> = {
  travel: ["msgs", "lost", "deadline", "quotes", "posts", "leads"],
  professional: ["msgs", "lost", "late", "leads", "quotes", "kpis"],
  gov: ["msgs", "lost", "deadline", "late", "inconsistent_service", "audits"],
  hotels: ["msgs", "lost", "late", "leads", "posts", "kpis"],
  retail: ["msgs", "leads", "inventory", "invoices", "posts", "kpis"],
  transport: ["msgs", "lost", "deadline", "late", "invoices", "kpis"],
};
export const firstChallenges = (industry?: string): string[] => INDUSTRY_FIRST[industry ?? ""] ?? ["msgs", "lost", "leads", "quotes", "posts", "kpis"];

// ── The calculator (reuses billing.ts) ─────────────────────────────────────
const round = (n: number) => Math.round(n * 100) / 100;
/** ServeFast monthly-billing price at a tier, without duplicating the private table. */
const servefastMonthly = (tier: number) => round(packagesAppsMonthly(tier) - itemMonthly(120, tier) - itemMonthly(15, tier));
/** A marketplace item's monthly-billing price (×1.2 already applied). */
export function itemMonthlyBilling(item: MarketplaceItem, tier: number): number {
  if (item.id === "mk-servefast") return servefastMonthly(tier);
  return priceAtTier(item.monthly_price, tier);
}
/** Yearly-billing per-month price = monthly ÷ 1.2 (you pay 10 months a year). */
export const yearlyPerMonth = (monthlyBilling: number) => round(monthlyBilling / MONTHLY);
/** Included implementation = the tier's hours (matches the workspace); fee = hours × SAR 150. */
export function implementation(tier: number): { hours: number; fee: number } {
  const hours = tierHours(Math.min(tier, 6));
  return { hours, fee: round(hours * IMPL_RATE_SAR) };
}
export { IMPL_RATE_SAR };
