/**
 * I13 §2 — Senaiy's "get to know you" script. Phase 1 asks ONLY facts it can't guess: the industry, services,
 * customers, channels, lead sources, departments, roles, headcount, tools and old data. It never asks about
 * workflows, SLAs, reply times or keys — those are prepared in phase 2 and confirmed there. Industry-specific
 * options appear only after the industry is known. Pure DATA; the Phase1 engine resolves options from answers.
 */
import type { Loc } from "@/data/types";

const L = (ar: string, en: string): Loc => ({ ar, en });

/** The structured answers phase 1 collects — phase 2 builds every Draft from these. */
export interface Phase1Answers {
  industry: string;                 // INDUSTRIES key (or "other")
  industryOther?: string;
  services: string[];               // service labels (EN) the company offers
  customers: string;                // "individuals" | "companies" | "both"
  channels: string[];               // channel keys they receive customers on
  leadSources: string[];            // where new customers come from
  departments: string[];            // department labels (EN)
  roles: Record<string, string[]>;  // department label → role labels
  headcount: Record<string, number>;// department label → people count
  tools: string[];                  // tool keys they use today
  oldData: string[];                // "customers" | "companies" | "open_requests" | "none"
}

export const emptyAnswers = (): Phase1Answers => ({ industry: "", services: [], customers: "", channels: [], leadSources: [], departments: [], roles: {}, headcount: {}, tools: [], oldData: [] });

/** Per-industry assumptions Senaiy preselects (services · departments · roles per department). */
export interface IndustryConfig { services: Loc[]; departments: Loc[]; roles: Record<string, Loc[]> }
export const IND_CONFIG: Record<string, IndustryConfig> = {
  travel: {
    services: [L("طيران", "Flights"), L("فنادق", "Hotels"), L("تأشيرات", "Visas"), L("رحلات جماعية", "Group trips"), L("باقات عمرة", "Umrah packages")],
    departments: [L("مبيعات", "Sales"), L("عمليات", "Operations"), L("تأشيرات", "Visas"), L("مالية", "Finance"), L("خدمة العملاء", "Customer service")],
    roles: { Sales: [L("موظف مبيعات", "Sales agent"), L("مدير مبيعات", "Sales manager")], Operations: [L("موظف حجوزات", "Booking officer"), L("مدير عمليات", "Operations manager")], Visas: [L("موظف تأشيرات", "Visa officer")], Finance: [L("محاسب", "Accountant")], "Customer service": [L("ممثل خدمة", "Service rep")] },
  },
  cleaning: {
    services: [L("تنظيف منازل", "Home cleaning"), L("تنظيف مكاتب", "Office cleaning"), L("تنظيف عميق", "Deep cleaning"), L("مكافحة حشرات", "Pest control")],
    departments: [L("مبيعات", "Sales"), L("عمليات", "Operations"), L("مالية", "Finance"), L("خدمة العملاء", "Customer service")],
    roles: { Sales: [L("موظف مبيعات", "Sales agent")], Operations: [L("مشرف ميداني", "Field supervisor"), L("فني", "Technician")], Finance: [L("محاسب", "Accountant")], "Customer service": [L("ممثل خدمة", "Service rep")] },
  },
  maintenance: {
    services: [L("صيانة تكييف", "AC maintenance"), L("سباكة", "Plumbing"), L("كهرباء", "Electrical"), L("عقود صيانة", "Maintenance contracts")],
    departments: [L("مبيعات", "Sales"), L("عمليات", "Operations"), L("مالية", "Finance"), L("خدمة العملاء", "Customer service")],
    roles: { Sales: [L("موظف مبيعات", "Sales agent")], Operations: [L("فني", "Technician"), L("مدير عمليات", "Operations manager")], Finance: [L("محاسب", "Accountant")], "Customer service": [L("ممثل خدمة", "Service rep")] },
  },
  professional: {
    services: [L("استشارات", "Consulting"), L("تدقيق", "Audit"), L("تدريب", "Training")],
    departments: [L("مبيعات", "Sales"), L("تسليم", "Delivery"), L("مالية", "Finance")],
    roles: { Sales: [L("مدير حساب", "Account manager")], Delivery: [L("استشاري", "Consultant"), L("مدير مشروع", "Project manager")], Finance: [L("محاسب", "Accountant")] },
  },
};
const DEFAULT_CONFIG: IndustryConfig = {
  services: [L("استشارة", "Consultation"), L("زيارة خدمة", "Service visit"), L("اشتراك", "Subscription")],
  departments: [L("مبيعات", "Sales"), L("عمليات", "Operations"), L("مالية", "Finance")],
  roles: { Sales: [L("موظف مبيعات", "Sales agent")], Operations: [L("موظف عمليات", "Operations officer")], Finance: [L("محاسب", "Accountant")] },
};
export const configFor = (industry: string): IndustryConfig => IND_CONFIG[industry] ?? DEFAULT_CONFIG;

/** The 8 industries offered as chips in Q1 (from the onboarding config), + a prototype-friendly set. */
export const Q1_INDUSTRIES: { key: string; label: Loc; icon: string }[] = [
  { key: "travel", label: L("السفر والسياحة", "Travel and tourism"), icon: "plane" },
  { key: "cleaning", label: L("التنظيف", "Cleaning"), icon: "sparkles" },
  { key: "maintenance", label: L("الصيانة", "Maintenance"), icon: "wrench" },
  { key: "professional", label: L("الاستشارات", "Consulting"), icon: "briefcase" },
  { key: "healthcare", label: L("عيادة", "Clinic"), icon: "stethoscope" },
  { key: "retail", label: L("التجزئة", "Retail"), icon: "shopping-bag" },
];

export interface P1Opt { key: string; label: Loc; icon?: string; brand?: string }
const o = (key: string, ar: string, en: string, icon?: string, brand?: string): P1Opt => ({ key, label: L(ar, en), icon, brand });

/** Q4 — channels, with brand logos. */
export const CHANNEL_OPTS: P1Opt[] = [
  o("whatsapp", "واتساب", "WhatsApp", undefined, "whatsapp"), o("instagram", "إنستغرام", "Instagram", undefined, "instagram"),
  o("facebook", "فيسبوك", "Facebook", undefined, "facebook"), o("tiktok", "تيك توك", "TikTok", undefined, "tiktok"),
  o("snapchat", "سناب شات", "Snapchat", undefined, "snapchat"), o("x", "إكس", "X", undefined, "x"),
  o("email", "البريد", "Email", "mail"), o("phone", "الهاتف", "Phone", "phone"),
  o("webform", "نموذج الموقع", "Website form", "globe"),
];
/** Q5 — lead sources, with icons. */
export const LEAD_OPTS: P1Opt[] = [
  o("social", "وسائل التواصل", "Social media", "share-2"), o("walkins", "زيارات مباشرة", "Walk-ins", "store"),
  o("referrals", "إحالات", "Referrals", "users"), o("website", "الموقع", "Website", "globe"),
  o("corporate", "حسابات مؤسسية", "Corporate accounts", "building-2"), o("ads", "إعلانات", "Ads", "megaphone"),
];
/** Q9a — tools, with brand logos. */
export const TOOL_OPTS: P1Opt[] = [
  o("whatsapp", "واتساب للأعمال", "WhatsApp Business", undefined, "whatsapp"), o("stripe", "سترايب", "Stripe", undefined, "stripe"),
  o("paypal", "باي بال", "PayPal", undefined, "paypal"), o("mada", "مدى", "Mada", undefined, "mada"),
  o("tabby", "تابي", "Tabby", undefined, "tabby"), o("tamara", "تمارا", "Tamara", undefined, "tamara"),
  o("gcal", "تقويم جوجل", "Google Calendar", undefined, "googlecalendar"), o("outlook", "أوتلوك", "Outlook", undefined, "outlook"),
  o("quickbooks", "كويك بوكس", "QuickBooks", undefined, "quickbooks"), o("zoho", "زوهو", "Zoho", undefined, "zoho"),
  o("excel", "ملفات إكسل", "Excel sheets", undefined, "excel"),
];
/** Q9b — old data. */
export const OLDDATA_OPTS: P1Opt[] = [
  o("customers", "عملاء", "Customers", "contact"), o("companies", "شركات", "Companies", "building-2"),
  o("open_requests", "طلبات مفتوحة", "Open requests", "inbox"), o("none", "لا بيانات قديمة", "No old data", "x"),
];

/** The 4 topics (the progress bar segments). */
export const PHASE1_TOPICS: { id: string; title: Loc; count: number }[] = [
  { id: "business", title: L("نشاطك", "Your business"), count: 3 },
  { id: "reach", title: L("كيف يصلك العملاء", "How customers reach you"), count: 2 },
  { id: "team", title: L("فريقك", "Your team"), count: 3 },
  { id: "tools", title: L("أدواتك وبياناتك", "Your tools and data"), count: 1 },
];
export const TOTAL_QUESTIONS = 9;

/** The loading status lines (§5). */
export const LOADING_LINES: Loc[] = [
  L("جارٍ إنشاء أقسامك…", "Creating your departments…"),
  L("إعداد الأدوار والصلاحيات…", "Setting up roles and permissions…"),
  L("تحضير مسار التأشيرات…", "Preparing your visa workflow…"),
  L("بناء مراحل المبيعات…", "Building your sales stages…"),
  L("إضافة قنواتك…", "Adding your channels…"),
  L("على وشك الانتهاء…", "Almost there…"),
];
