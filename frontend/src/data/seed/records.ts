import type {
  Subscription, Invoice, CoinWallet, CoinLedgerRow, Backup, DeliveryItem, SewarApp,
  BuildRequest, BizSection, BuilderPlanItem, BuilderMsg, Version, ReviewRequest, SupportRequest, Deployment, Agent, MarketplaceItem,
  ImplementerAccess, Session, TeamHours, TestPersona, TestScenario, ProjectDocument, ProjectDoc, ImplementationStep, Loc, Deliverable, Transaction, AgentLog, AgentOutputTable, Copilot, CatalogApp, ImplItem,
  SystemApp, Launcher, ProjectSettings, BillingSettings, AccountSettings,
} from "@/data/types";

const L = (ar: string, en: string) => ({ ar, en });

// ---------- Brand kit (B8 §8) — account-wide, copied into new projects that opt in ----------
export const brand_kit: import("@/data/types").BrandKit = {
  primary: "#512195", secondary: "#0F172A", accent: "#FE4E18",
  font_heading: "Alexandria", font_body: "Alexandria", corners: "soft",
};

// ---------- Billing settings (saved cards · company details · invoice recipients) ----------
export const billing_settings: BillingSettings = {
  cards: [
    { id: "card-mada", brand: "mada", last4: "4242", exp: "11/28", bank: "Al Rajhi Bank", is_default: true },
    { id: "card-visa", brand: "visa", last4: "1468", exp: "12/26", bank: "Riyad Bank", is_default: false },
  ],
  company: { name: "Rihlat Travel", legal_name: "Rihlat Travel and Tourism Co.", vat: "300123456700003", cr: "1010123456", address: "King Fahd Rd, Riyadh", industry: "Travel & Tourism", country: "Saudi Arabia", city: "Riyadh", currency: "SAR", users: 12 },
  invoice_recipients: ["zeina@rihlat.sa", "finance@rihlat.sa"],
};

// ---------- Account settings (profile · notifications · security) ----------
const notifCat = (on: boolean) => ({ on, channels: ["inapp", "email"] });
export const settings: AccountSettings = {
  profile: { first_name: "Zeina", last_name: "Mohamed", mobile: "501234567", mobile_cc: "SA", job_title: "Operations Manager", department: "Operations", language: "en", theme: "dark" },
  notifications: {
    channels: { inapp: true, email: true, whatsapp: false },
    categories: { billing: notifCat(true), implementation: notifCat(true), ai: notifCat(true), help: notifCat(true), builder: notifCat(false) },
  },
  security: {
    provider: "email", two_factor: false, two_factor_method: "email", login_alerts: true,
    sessions: [
      { id: "s-1", device: "Windows", browser: "Chrome", city: "Riyadh", at: "2026-11-13 09:10", current: true },
      { id: "s-2", device: "iPhone", browser: "Safari", city: "Riyadh", at: "2026-11-12 18:40" },
      { id: "s-3", device: "macOS", browser: "Firefox", city: "Dubai", at: "2026-11-10 11:05" },
    ],
  },
};

// ---------- Subscription (money single source, §13.1/§13.2) ----------
export const subscription: Subscription = {
  plan_name: L("القياسية", "Standard"),
  tier: 2, support_tier: "basic",
  started: "2026-09-01", term_months: 12, cycle: "monthly", auto_renew: true,
  next_billing: "2026-12-01", annual_saving_pct: 15,
  card: { last4: "1234", exp: "12/28" },
  pay_lines: [
    { key: "servefast", kind: "apps", what: L("ServeFast — الفئة 2", "ServeFast, Tier 2"), explanation: L("CRM والتذاكر والقنوات والخدمات", "CRM, Ticket, Omnichannel and Service Management"), amount: 981.00, status: "active" },
    { key: "quotation", kind: "apps", what: L("إدارة عروض الأسعار", "Quotation Management"), explanation: L("إضافة", "Add-on"), amount: 101.25, status: "active" },
    { key: "sada", kind: "apps", what: L("صدى — الفئة 2", "Sada, Tier 2"), explanation: L("إدارة المحتوى والنشر", "Content and Publish Management"), amount: 810.00, status: "active" },
    { key: "sewar", kind: "sewar", what: L("سِوار القياسية", "Sewar Standard"), explanation: L("3,000 كوين كل شهر", "3,000 coins every month"), amount: 1125.00, status: "active" },
    { key: "agents", kind: "agents", what: L("وكلاء الذكاء الاصطناعي", "AI agents"), explanation: L("3 وكلاء في فريقك", "3 agents on your team"), amount: 984.38, status: "active" },
  ],
  onetime_fees: [
    { key: "implementation", label: L("رسوم التنفيذ — 116 ساعة", "Implementation fees — 116 hours"), explanation: L("فريقنا يُعدّ نظامك", "Our team setting up your system"), total: 17400.00, paid: 10440.00, status: "partially_paid" },
    { key: "installation", label: L("رسوم التثبيت", "Installation fees"), explanation: L("سِوار يثبّت تطبيقاتك على نظامك", "Sewar installing your apps on your system"), total: 4032.00, paid: 4032.00, status: "paid" },
  ],
  counters: { impl_hours_used: 46, impl_hours_total: 116, sessions_remaining: 5, sessions_total: 10, ai_credits_used: 2010, ai_credits_total: 0, open_tickets: 2 },
  server: { name: "RH-PRO-01", specs: "8 vCPU · 32 GB RAM · 500 GB SSD", country: L("السعودية", "Saudi Arabia"), storage_used: 120, storage_total: 500 },
  system: { address: "rihlat.solvfast.com", status: "running", users_count: 12, active_users: 6, allowed_users: 8, link_status: "connected", last_seen: "2026-11-03 13:40", login_user: "zeina@rihlat.sa", login_role: L("مدير النظام — صلاحية كاملة", "System Manager — full access"), signin_url: "rihlat.solvfast.com/login", password_set: false },
  custom_domain: { domain: "", status: "none", cname: { type: "CNAME", name: "app", value: "rihlat.solvfast.com" } },
  has_published_before: true,
  liability_acknowledged: true,
  client: { name: L("رحلات", "Rihlat Travel"), country: L("السعودية", "Saudi Arabia"), industry: L("السفر والسياحة", "Travel & Tourism"), tagline: L("كل رحلة، مسار واحد.", "Every journey, one path."), source: "SolvFast HQ", users: 12 },
  engineer: "Ahmad Al-Rashid", account_manager: "Layla Hassan",
};

// ---------- Invoices (§13.2) ----------
export const invoices: Invoice[] = [
  { id: "INV-2026-011", type: "subscription", period: L("نوفمبر 2026", "November 2026"), installment: "3/12", date: "2026-11-01", amount: 4001.63, status: "due" },
  { id: "INV-2026-010", type: "subscription", period: L("أكتوبر 2026", "October 2026"), installment: "2/12", date: "2026-10-01", amount: 4001.63, status: "paid" },
  { id: "INV-2026-009", type: "subscription", period: L("سبتمبر 2026", "September 2026"), installment: "1/12", date: "2026-09-01", amount: 4001.63, status: "paid" },
  { id: "INV-2026-IMPL-001", type: "implementation", period: L("الدفعة الأولى", "First payment"), date: "2026-09-01", amount: 10440, status: "paid" },
  { id: "INV-2026-INST-001", type: "installation", period: L("ServeFast وصدى", "ServeFast and Sada"), date: "2026-09-01", amount: 4032, status: "paid" },
];

// ---------- Coins (§13.4) ----------
export const wallet: CoinWallet = { monthly_grant: 3000, next_grant: 3000, next_grant_date: "2026-12-01", package_key: "standard", topup_coins_added: 0 };
export const ledger: CoinLedgerRow[] = [
  { id: "cl-1", date: "2026-11-01", app_id: "app-supplier-contracts", request_label: L("مرحلة اعتماد العقود", "Approval stage for contracts"), coins: 300, build_request_id: "br-1" },
  { id: "cl-2", date: "2026-10-30", app_id: "app-visa-portal", request_label: L("رفع المستندات وصفحة الحالة", "Document upload and status page"), coins: 520 },
  { id: "cl-3", date: "2026-10-29", app_id: "app-rihlat-website", request_label: L("قسم العروض الجديد", "New offers section"), coins: 90 },
  { id: "cl-4", date: "2026-10-28", app_id: "app-trip-feedback", request_label: L("النسخة الأولى (متوقفة عند الحد)", "First version (paused at cap)"), coins: 230 },
];

// ---------- Backups (§13.1) ----------
export const backups: Backup[] = [
  { id: "bk-1", datetime: "2026-11-02 03:00", size: "2.3 GB", kind: "automatic" },
  { id: "bk-2", datetime: "2026-11-01 03:00", size: "2.2 GB", kind: "automatic" },
  { id: "bk-3", datetime: "2026-10-31 16:20", size: "2.2 GB", kind: "manual", by: "Zeina Mohamed" },
];

// ---------- Delivery (§13.3) ----------
const dphase = (done: string[], prog: string[] = []) =>
  ["initial_setup", "data_migration", "configuration", "testing", "training", "go_live"].map((k) => ({
    phase_key: k, status: done.includes(k) ? "done" : prog.includes(k) ? "in_progress" : "not_started",
  }));
export const delivery: DeliveryItem[] = [
  { id: "dl-crm", name: L("إدارة علاقات العملاء", "CRM"), logo_key: "crm", kind: "app", status: "delivered", phases: dphase(["initial_setup", "data_migration", "configuration", "testing", "training", "go_live"]) },
  { id: "dl-ticket", name: L("إدارة التذاكر", "Ticket Management"), logo_key: "ticket-management", kind: "app", status: "delivered", phases: dphase(["initial_setup", "data_migration", "configuration", "testing", "training", "go_live"]) },
  { id: "dl-service", name: L("إدارة الخدمات", "Service Management"), logo_key: "service-management", kind: "app", status: "under_implementation", phases: dphase(["initial_setup", "data_migration", "configuration"], ["testing"]) },
  { id: "dl-omni", name: L("إدارة القنوات", "Omnichannel Management"), logo_key: "omnichannel", kind: "addon", status: "under_implementation", phases: dphase(["initial_setup"], ["data_migration"]) },
  { id: "dl-quotation", name: L("إدارة عروض الأسعار", "Quotation Management"), logo_key: "quotation", kind: "addon", status: "under_implementation", phases: dphase(["initial_setup"], ["data_migration"]) },
  { id: "dl-content", name: L("إدارة المحتوى", "Content Management"), logo_key: "content-management", kind: "app", status: "delivered", phases: dphase(["initial_setup", "data_migration", "configuration", "testing", "training", "go_live"]) },
  { id: "dl-publish", name: L("إدارة النشر", "Publish Management"), logo_key: "publish-management", kind: "app", status: "under_implementation", phases: dphase(["initial_setup", "data_migration"], ["configuration"]) },
  { id: "dl-stripe", name: L("Stripe", "Stripe"), kind: "integration", status: "delivered", phases: dphase(["initial_setup", "data_migration", "configuration", "testing", "training", "go_live"]) },
  { id: "dl-twilio", name: L("Twilio", "Twilio"), kind: "integration", status: "under_implementation", phases: dphase(["initial_setup", "data_migration"], ["configuration"]) },
  { id: "dl-mailchimp", name: L("Mailchimp", "Mailchimp"), kind: "integration", status: "delivered", phases: dphase(["initial_setup", "data_migration", "configuration", "testing", "training", "go_live"]) },
];

/** Packages for Overview (brief §5.2 / Phase-1 §3): core apps + add-ons, Omnichannel nested inside ServeFast. */
export const packages = [
  { id: "pkg-servefast", name: L("ServeFast", "ServeFast"), category: L("قطاعي", "Industry"), logo_key: "servefast",
    core: ["dl-crm", "dl-ticket", "dl-omni", "dl-service"], addons: ["dl-quotation"] },
  { id: "pkg-sada", name: L("صدى", "Sada"), category: L("تكميلي", "Complementary"), logo_key: "sada",
    core: ["dl-content", "dl-publish"], addons: [] },
];

// ---------- Apps (§13.4) ----------
const pages = (...n: [string, string][]) => n.map(([ar, en]) => ({ name: L(ar, en) }));
export const apps: SewarApp[] = [
  { id: "app-crm", name: L("إدارة علاقات العملاء", "CRM"), origin: "subscription", audience: "employees", platforms: ["web"], status: "published", version: 14, last_published_at: "2026-10-20", pages: pages(["العملاء", "Customers"], ["الفرص", "Opportunities"]), entities: [{ name: L("عميل", "Customer"), fields: ["name", "phone", "email"] }], sayr_settings: [{ name: L("دورة حياة الفرصة", "Opportunity lifecycle"), kind: L("دورة حياة", "Lifecycle"), change: "as_is" }] },
  { id: "app-ticket-management", name: L("إدارة التذاكر", "Ticket Management"), origin: "subscription", audience: "employees", platforms: ["web"], status: "published", version: 9, last_published_at: "2026-10-15", pages: pages(["التذاكر", "Tickets"]), entities: [{ name: L("تذكرة", "Ticket"), fields: ["subject", "status", "priority"] }], sayr_settings: [{ name: L("سياسة SLA", "SLA policy"), kind: L("SLA", "SLA"), change: "as_is" }] },
  { id: "app-service-management", name: L("إدارة الخدمات", "Service Management"), origin: "subscription", audience: "employees", platforms: ["web"], status: "published", version: 11, last_published_at: "2026-10-18", pages: pages(["طلبات الخدمة", "Service requests"]), entities: [{ name: L("طلب خدمة", "Service request"), fields: ["title", "stage"] }], sayr_settings: [{ name: L("مراحل الطلب", "Request stages"), kind: L("دورة حياة", "Lifecycle"), change: "as_is", stages: [L("مُقدّم", "Submitted"), L("قيد المراجعة", "Under review"), L("معتمد", "Approved")] }] },
  { id: "app-omnichannel", name: L("إدارة القنوات", "Omnichannel Management"), origin: "subscription", audience: "employees", platforms: ["web"], status: "published", version: 8, last_published_at: "2026-10-10", pages: pages(["المحادثات", "Conversations"]), entities: [{ name: L("محادثة", "Conversation"), fields: ["channel", "status"] }], sayr_settings: [] },
  { id: "app-visa-portal", name: L("بوابة طلبات التأشيرات", "Visa Requests Portal"), origin: "sewar", case_key: "client_portal", audience: "customers", platforms: ["web", "mobile"], status: "published", version: 3, last_published_at: "2026-10-25", delivered_at: "2026-10-25", delivered_version: 3, pages: pages(["طلباتي", "My requests"], ["رفع المستندات", "Upload documents"], ["الحالة", "Status"]), entities: [{ name: L("طلب تأشيرة", "Visa request"), fields: ["applicant", "country", "stage", "internal_notes"] }], sayr_settings: [{ name: L("مراحل التأشيرة", "Visa stages"), kind: L("دورة حياة", "Lifecycle"), change: "new", stages: [L("مُقدّم", "Submitted"), L("قيد التدقيق", "Under check"), L("معتمد", "Approved")] }] },
  { id: "app-rihlat-website", name: L("موقع رحلات", "Rihlat Website"), origin: "sewar", case_key: "website", audience: "customers", platforms: ["web"], status: "published", version: 6, archived: true, last_published_at: "2026-10-29", delivered_at: "2026-10-29", delivered_version: 6, pages: pages(["الرئيسية", "Home"], ["العروض", "Offers"], ["تواصل معنا", "Contact"]), entities: [{ name: L("عرض", "Offer"), fields: ["title", "price"] }], sayr_settings: [] },
  { id: "app-supplier-contracts", name: L("عقود المورّدين", "Supplier Contracts"), origin: "sewar", case_key: "business_app", audience: "employees", platforms: ["web"], status: "published_changes_saved", version: 5, last_published_at: "2026-10-31", delivered_at: "2026-10-22", delivered_version: 4, pages: pages(["العقود", "Contracts"], ["المورّدون", "Suppliers"]), entities: [{ name: L("عقد", "Contract"), fields: ["supplier", "value", "end_date"] }], sayr_settings: [{ name: L("مراحل العقد", "Contract stages"), kind: L("دورة حياة", "Lifecycle"), change: "changed", stages: [L("مسودة", "Draft"), L("اعتماد", "Approval"), L("ساري", "Active")] }] },
  { id: "app-trip-feedback", name: L("تقييم الرحلة", "Trip Feedback"), origin: "sewar", case_key: "client_mobile", audience: "customers", platforms: ["mobile"], status: "saved", version: 0, pages: pages(["التقييم", "Feedback"]), entities: [{ name: L("تقييم", "Feedback"), fields: ["trip", "rating", "comment"] }], sayr_settings: [] },
  { id: "app-supplier-payments", name: L("مدفوعات المورّدين", "Supplier Payments"), origin: "sewar", case_key: "legacy_app", audience: "employees", platforms: ["web"], status: "published", version: 2, last_published_at: "2026-10-20", delivered_at: "2026-10-20", delivered_version: 2, pages: pages(["المدفوعات", "Payments"], ["المورّدون", "Suppliers"]), entities: [{ name: L("دفعة", "Payment"), fields: ["supplier", "amount", "date"] }], sayr_settings: [{ name: L("مراحل الدفعة", "Payment stages"), kind: L("دورة حياة", "Lifecycle"), change: "new", stages: [L("مستحقة", "Due"), L("معتمدة", "Approved"), L("مدفوعة", "Paid")] }] },
];

// ---------- Build requests (§13.5) ----------
// A full business analysis (B5 §3.2) for a seeded, live project.
const bizFor = (overviewAr: string, overviewEn: string, who: [string, string][], feats: [string, string][]): BizSection[] => [
  { heading: L("نظرة عامة", "Overview"), body: L(overviewAr, overviewEn) },
  { heading: L("المشكلة التي يحلّها", "The problem it solves"), body: L("يستبدل الجداول المتفرقة والبريد بمسار واحد واضح يتابعه الجميع.", "Replaces scattered spreadsheets and email with one clear path everyone follows.") },
  { heading: L("من يستخدمه", "Who uses it"), bullets: who.map(([a, e]) => L(a, e)) },
  { heading: L("الميزات الرئيسية", "Main features"), bullets: feats.map(([a, e]) => L(a, e)) },
  { heading: L("الرحلات", "Journeys"), steps: [
    { role: L("الموظّف", "Officer"), items: [L("ينشئ سجلًا جديدًا.", "Creates a new record."), L("يرسله للاعتماد.", "Sends it for approval.")] },
    { role: L("المدير", "Manager"), items: [L("يراجع الطلب.", "Reviews the request."), L("يعتمد أو يطلب تعديلًا.", "Approves or asks for a change.")] },
  ] },
  { heading: L("القواعد", "Rules"), bullets: [L("يُعتمد ما يزيد عن 50,000 ر.س من المدير.", "Anything above SAR 50,000 needs a manager's approval."), L("كل دور يرى سجلاته فقط.", "Each role sees only its own records.")] },
  { heading: L("غير مشمول", "Not included"), bullets: [L("لا مدفوعات إلكترونية في هذه النسخة.", "No online payments in this version.")] },
];
// Plan titles per project type — first entry is the one still Waiting for the client.
const PLAN_SETS: Record<string, [string, string][]> = {
  business_app: [ // Supplier Contracts
    ["عمود تاريخ التجديد في قائمة العقود", "Renewal date column on the Contracts list"],
    ["تنبيه قبل انتهاء العقد بـ30 يومًا", "A reminder 30 days before a contract ends"],
    ["مرحلة اعتماد العقود الكبيرة", "An approval stage for large contracts"],
    ["تبويب المستندات في صفحة العقد", "A Documents tab on the contract page"],
    ["بحث وفرز في قائمة العقود", "Search and sort on the Contracts list"],
    ["لوحة بمؤشرات العقود", "A dashboard with contract KPIs"],
  ],
  legacy_app: [ // Supplier Payments
    ["تصدير كشف المدفوعات إلى Excel", "Export the payments statement to Excel"],
    ["عمود الاستحقاق في قائمة المدفوعات", "A Due date column on the Payments list"],
    ["مرحلة اعتماد الدفعات الكبيرة", "An approval stage for large payments"],
    ["تنبيه بالدفعات المتأخرة", "An alert for overdue payments"],
    ["ربط الدفعة بالمورّد", "Link each payment to its supplier"],
    ["لوحة بإجمالي المستحقات", "A dashboard of total dues"],
  ],
  website: [ // Rihlat Website
    ["قسم آراء العملاء في الصفحة الرئيسية", "A testimonials section on the home page"],
    ["صفحة تفاصيل لكل عرض", "A detail page for each offer"],
    ["نموذج طلب عرض سعر", "A request-a-quote form"],
    ["معرض صور للرحلات", "A photo gallery for the trips"],
    ["دعم اللغتين في كل الصفحات", "Both languages across every page"],
    ["ربط واتساب للتواصل", "A WhatsApp contact button"],
  ],
  client_portal: [ // Visa Requests Portal
    ["إشعار للعميل عند تغيّر الحالة", "Notify the client when the status changes"],
    ["رفع أكثر من مستند للطلب", "Upload more than one document per request"],
    ["مرحلة تدقيق المستندات", "A document-check stage"],
    ["تتبّع حالة الطلب للعميل", "Status tracking for the client"],
    ["تسجيل دخول العميل", "Client sign-in"],
    ["قائمة طلباتي للعميل", "A My requests list for the client"],
  ],
};
const plansFor = (today: string, case_key = "business_app"): BuilderPlanItem[] => {
  const titles = PLAN_SETS[case_key] ?? PLAN_SETS.business_app;
  const approved = titles.slice(1).map((ti, i): BuilderPlanItem => ({
    id: `pl-seed-${case_key}-${i}`, title: L(ti[0], ti[1]), status: "approved", by: "Zeina", date: `2026-10-${String(10 + i).padStart(2, "0")}`,
    overview: L("تحسين صغير على التطبيق المباشر.", "A small improvement to the live app."),
    changes: [L(`تغيير: ${ti[0]}`, `Change: ${ti[1]}`)],
  }));
  const waiting: BuilderPlanItem = { id: `pl-seed-wait-${case_key}`, title: L(titles[0][0], titles[0][1]), status: "waiting", date: today,
    overview: L("خطة بانتظار اعتمادك.", "A plan waiting for your approval."),
    changes: [L(`تغيير: ${titles[0][0]}`, `Change: ${titles[0][1]}`)] };
  return [waiting, ...approved];
};
// A live project's short transcript: the 7 stage-passed cards + the live message.
let bmN = 0; const bm = () => `bm-seed-${bmN++}`;
const liveMsgs = (): BuilderMsg[] => [
  { id: bm(), role: "sewar", text: L("كتبت تحليل الأعمال.", "I've written the business analysis."), card: "stage_passed", stage: 1, coins: 40 },
  { id: bm(), role: "sewar", text: L("اعتُمدت الخطة.", "The plan was approved."), card: "stage_passed", stage: 2, coins: 60 },
  { id: bm(), role: "sewar", text: L("بُنيت الشاشات.", "The screens were built."), card: "stage_passed", stage: 3, coins: 120 },
  { id: bm(), role: "sewar", text: L("وُصّلت البيانات.", "The data was connected."), card: "stage_passed", stage: 4, coins: 80 },
  { id: bm(), role: "sewar", text: L("نجحت كل الاختبارات.", "All tests passed."), card: "stage_passed", stage: 5, coins: 40 },
  { id: bm(), role: "sewar", text: L("لا شاشات بطيئة.", "No slow screens."), card: "stage_passed", stage: 6, coins: 20 },
  { id: bm(), role: "sewar", text: L("التطبيق مباشر الآن.", "The app is now live.") },
];
const TESTS = (): import("@/data/types").StageResult[] => [
  { label: L("موظّف مشتريات ينشئ عقدًا ويرسله للاعتماد", "A procurement officer creates a contract and sends it for approval"), pass: true },
  { label: L("مدير يعتمد عقدًا فوق الحد", "A manager approves a contract above the limit"), pass: true },
  { label: L("كل دور يرى سجلاته فقط", "Each role sees only its own records"), pass: true },
];
const SPEED = (): import("@/data/types").StageResult[] => [
  { label: L("القائمة تفتح في 0.6 ثانية", "The list opens in 0.6s"), pass: true },
  { label: L("صفحة السجل تفتح في 0.4 ثانية", "The record page opens in 0.4s"), pass: true },
];
const STAGE_DATES_LIVE = { 1: "2026-09-10", 2: "2026-09-14", 3: "2026-09-20", 4: "2026-09-24", 5: "2026-09-27", 6: "2026-09-29", 7: "2026-10-02" };
const stagedLive = (id: string, app_id: string, case_key: string, biz: BizSection[], inReview = false): BuildRequest => ({
  id, app_id, case_key, status: inReview ? "in_review" : "published", stories: [], cap_coins: 0, consumed_coins: 0, messages: [],
  built: true, stage: inReview ? 7 : 8, stage_dates: inReview ? { 1: "2026-10-18", 2: "2026-10-20", 3: "2026-10-22", 4: "2026-10-23", 5: "2026-10-24", 6: "2026-10-25" } : STAGE_DATES_LIVE,
  biz, plans: plansFor("2026-11-03", case_key), tests: TESTS(), speed: SPEED(), bmsgs: liveMsgs(),
});

export const buildRequests: BuildRequest[] = [
  stagedLive("br-1", "app-supplier-contracts", "business_app", bizFor(
    "عقود المورّدين تطبيق أعمال داخل نظام رحلات، يتابع كل عقد من المسودة إلى التجديد.", "Supplier Contracts is a business app inside Rihlat's system that tracks every contract from draft to renewal.",
    [["المشتريات", "Procurement"], ["المالية", "Finance"], ["مدير النظام", "System Manager"]],
    [["قائمة العقود مع الموردين والقيم والتواريخ", "A contracts list with suppliers, values and dates"], ["صفحة عقد بمراحله", "A contract page with its stages"], ["تنبيهات التجديد", "Renewal reminders"]])),
  stagedLive("br-sp", "app-supplier-payments", "legacy_app", bizFor(
    "مدفوعات المورّدين إعادة بناء للنظام القديم مع نقل بياناته.", "Supplier Payments is a rebuild of the old system with its data moved over.",
    [["المحاسب", "Accountant"], ["المدير المالي", "Finance Manager"]],
    [["قائمة المدفوعات والمستحقات", "A payments and dues list"], ["تسجيل دفعة", "Record a payment"], ["تقرير نقل البيانات", "A data-transfer report"]])),
  stagedLive("br-web", "app-rihlat-website", "website", bizFor(
    "موقع رحلات العام لزوّاره، يحرّره الفريق بنفسه.", "Rihlat's public website for visitors, edited by the team.",
    [["الزائر", "Visitor"], ["فريق التسويق", "Marketing"]],
    [["صفحة رئيسية وعروض", "A home page and offers"], ["نموذج استفسار", "An enquiry form"], ["محتوى بلغتين", "Content in both languages"]])),
  stagedLive("br-visa", "app-visa-portal", "client_portal", bizFor(
    "بوابة طلبات التأشيرات لعملاء رحلات، يرفعون مستنداتهم ويتابعون حالتهم.", "The Visa Requests Portal for Rihlat's customers to upload documents and track status.",
    [["العميل", "Customer"], ["موظف التأشيرات", "Visa Officer"]],
    [["تسجيل دخول العميل", "Customer sign-in"], ["رفع المستندات", "Document upload"], ["صفحة الحالة بالمراحل", "A staged status page"]])),
  // Trip Feedback — a brand-new project still in the stage-1 interview (no gate reached yet).
  { id: "br-tf", app_id: "app-trip-feedback", case_key: "client_mobile", status: "draft", cap_coins: 0, consumed_coins: 0, stories: [],
    built: false, stage: 1, interview_step: 1, iv: ["customers"], stage_dates: {}, plans: [], tests: [], speed: [],
    messages: [],
    bmsgs: [
      { id: "bm-tf-0", role: "user", text: L("تطبيق جوال يقيّم فيه العميل رحلته بعد انتهائها.", "A mobile app where the customer rates their trip after it ends.") },
      { id: "bm-tf-1", role: "sewar", text: L("من سيستخدمه؟", "Who will use it?"), chips: [{ key: "customers", label: L("العملاء", "Customers") }, { key: "staff", label: L("الفريق", "The team") }] },
      { id: "bm-tf-2", role: "user", text: L("العملاء", "Customers") },
      { id: "bm-tf-3", role: "sewar", text: L("ما الذي سيتابعونه فيه؟", "What will they track in it?"), chips: [{ key: "feedback", label: L("التقييمات", "Ratings") }, { key: "trips", label: L("الرحلات", "Trips") }, { key: "other", label: L("شيء آخر", "Something else") }] },
    ] },
];

// ---------- Versions ----------
export const versions: Version[] = [
  // B9 — the unpublished "approval" work is NOT a version (it's unsaved builder work); v4 is the live version.
  { id: "v-sc-4", app_id: "app-supplier-contracts", number: 4, author: "Zeina Mohamed", datetime: "2026-10-31 14:10", summary: L("تبويب المستندات", "Documents tab"), is_live: true, kind: "published",
    changes: [{ kind: "new", label: L("تبويب المستندات", "Documents tab") }] },
  { id: "v-sc-3", app_id: "app-supplier-contracts", number: 3, author: "Zeina Mohamed", datetime: "2026-10-12 09:00", summary: L("حقول المورّد", "Supplier fields"), is_live: false, kind: "published" },
  { id: "v-sc-1", app_id: "app-supplier-contracts", number: 1, author: "Zeina Mohamed", datetime: "2026-10-05 11:00", summary: L("قائمة ونموذج العقود", "Contracts list and form"), is_live: false, kind: "published" },
  { id: "v-web-6", app_id: "app-rihlat-website", number: 6, author: "Zeina Mohamed", datetime: "2026-10-29 11:00", summary: L("قسم العروض", "Offers section"), is_live: true, kind: "published",
    changes: [{ kind: "new", label: L("قسم العروض في الرئيسية", "An offers section on the home page") }] },
  { id: "v-visa-3", app_id: "app-visa-portal", number: 3, author: "Zeina Mohamed", datetime: "2026-10-25 16:30", summary: L("رفع المستندات والحالة", "Document upload and status"), is_live: true, kind: "published" },
  { id: "v-sp-2", app_id: "app-supplier-payments", number: 2, author: "Zeina Mohamed", datetime: "2026-10-20 13:00", summary: L("قائمة المدفوعات ونقل البيانات", "Payments list and data transfer"), is_live: true, kind: "published",
    changes: [{ kind: "new", label: L("قائمة المدفوعات", "A payments list") }, { kind: "new", label: L("نقل البيانات القديمة", "The old data transfer") }] },
  { id: "v-sp-1", app_id: "app-supplier-payments", number: 1, author: "Zeina Mohamed", datetime: "2026-10-18 09:00", summary: L("الإصدار الأول", "First build"), is_live: false, kind: "published" },
];

// ---------- Review / expert requests (§13.5 scenarios 7,8) ----------
export const reviews: ReviewRequest[] = [
  // Visa v3: Waiting for review — NO comments yet (they appear only when the expert writes them via Prototype controls).
  { id: "rv-1", app_id: "app-visa-portal", version: 3, summary: L("رفع المستندات وصفحة الحالة للعملاء", "Document upload and status page for customers"), status: "in_review", sent_at: "2026-11-02 09:00", expected_at: "2026-11-03 14:00", expert: "Mariam S.", risk_items: ["first_publish_app", "customer_facing"], comments: [] },
  // Rihlat website v6: Approved.
  { id: "rv-2", app_id: "app-rihlat-website", version: 6, summary: L("قسم العروض الجديد", "New offers section"), status: "approved", sent_at: "2026-10-29 10:00", expected_at: "2026-10-30 12:00", decided_at: "2026-10-30", expert: "Mariam S.", risk_items: ["customer_facing"], comments: [] },
];
// ---------- Support requests (R4) — no messages; the team moves the request through its statuses ----------
export const support_requests: SupportRequest[] = [
  {
    // I10 — team help (hands-on): connect the off-catalogue booking system. Linked to session s-booking.
    id: "REQ-1045", subject: L("مساعدة الفريق · ربط نظام", "Team help · Connect a system"),
    category: "implementation", type: "team_help", status: "in_progress", priority: "medium",
    created: "2026-11-09 10:00", updated: "2026-11-10 12:30",
    first_response_at: "2026-11-09 12:00", last_team_response_at: "2026-11-10 12:30",
    assignee: "Ahmad Al-Rashid", assignee_role: "expert",
    session_topic: L("ربط نظام الحجز القديم", "Connect our old booking system"), session_slot: "2026-11-10|10:00",
    what: L("ربط نظام الحجز القديم لدينا.", "Connect our old booking system."),
    attachments: [],
    history: [{ status: "new", at: "2026-11-09 10:00" }, { status: "in_progress", at: "2026-11-09 12:00" }],
  },
  {
    id: "REQ-1041", subject: L("اربط Paymob ببوابة طلبات التأشيرات", "Connect Paymob to Visa Requests Portal"),
    category: "projects_sewar", type: "help_project", status: "in_progress", priority: "medium",
    created: "2026-11-12 09:00", updated: "2026-11-13 09:30",
    first_response_at: "2026-11-12 11:00", last_team_response_at: "2026-11-13 09:30",
    assignee: "Mariam S.", assignee_role: "expert",
    project_id: "app-visa-portal", version: 3,
    what: L("نحتاج ربط Paymob للدفع داخل بوابة طلبات التأشيرات.", "We need Paymob payment wired into the Visa Requests Portal."),
    attachments: [],
    estimate: { hours: 6, amount: 1080, note: L("إعداد سلة Paymob وخطافات الويب والإيصالات على بوابة طلبات التأشيرات.", "Set up Paymob checkout, webhooks and receipts on Visa Requests Portal."), assignee: "Mariam S.", status: "approved" },
    more_hours: { hours: 2, amount: 360, reason: L("يحتاج Paymob خطاف ويب ثانيًا للمستردات.", "Paymob needs a second webhook for refunds."), status: "pending" },
    history: [{ status: "new", at: "2026-11-12 09:00" }, { status: "in_progress", at: "2026-11-12 11:00" }],
  },
  {
    id: "REQ-1039", subject: L("رسائل واتساب تصل متأخرة في إدارة القنوات", "WhatsApp messages arrive late in Omnichannel"),
    category: "technical", type: "not_working", status: "waiting_for_you", priority: "urgent",
    created: "2026-11-01 15:00", updated: "2026-11-02 10:00",
    first_response_at: "2026-11-02 10:00", last_team_response_at: "2026-11-02 10:00",
    assignee: "Omar K.", assignee_role: "support",
    app_id: "app-omnichannel",
    what: L("تظهر رسائل واتساب متأخرة عدة دقائق في شاشة المحادثات.", "WhatsApp messages show up several minutes late in Conversations."),
    attachments: [],
    history: [{ status: "new", at: "2026-11-01 15:00" }, { status: "in_progress", at: "2026-11-02 10:00" }, { status: "waiting_for_you", at: "2026-11-02 10:00" }],
  },
  {
    id: "REQ-1030", subject: L("نسخة من الفاتورة INV-2026-010", "A copy of invoice INV-2026-010"),
    category: "billing", type: "invoice_question", status: "resolved", priority: "low",
    created: "2026-10-05 11:00", updated: "2026-10-06 09:00",
    first_response_at: "2026-10-06 09:00", resolved_date: "2026-10-06",
    assignee: "Omar K.", assignee_role: "support",
    what: L("أرجو إرسال نسخة PDF من الفاتورة INV-2026-010.", "Please send a PDF copy of invoice INV-2026-010."),
    attachments: [],
    history: [{ status: "new", at: "2026-10-05 11:00" }, { status: "in_progress", at: "2026-10-06 09:00" }, { status: "resolved", at: "2026-10-06 09:00" }],
  },
  {
    id: "REQ-1037", subject: L("وكيل جديد: مدقّق مستندات التأشيرة", "New agent: Visa Document Checker"),
    category: "ai_agents", type: "new_custom_agent", status: "in_progress", priority: "medium",
    created: "2026-11-11 09:00", updated: "2026-11-12 09:00",
    first_response_at: "2026-11-12 09:00", last_team_response_at: "2026-11-12 09:00",
    assignee: "Senaiy team", assignee_role: "support",
    agent_works_in: ["app-service-management"], agent_reports_to: "sara", agent_avatar: "knowledge-writer",
    agent_needs_approval: L("رفض مستند", "Rejecting a document"),
    what: L("يفحص مستندات التأشيرة المرفوعة ويذكر الناقص.", "Checks uploaded visa documents and lists what's missing."),
    attachments: [],
    history: [{ status: "new", at: "2026-11-11 09:00" }, { status: "in_progress", at: "2026-11-12 09:00" }],
  },
  {
    id: "REQ-1035", subject: L("وكيل جديد: مساعد عروض المجموعات", "New agent: Group Quote Assistant"),
    category: "ai_agents", type: "new_custom_agent", status: "resolved", priority: "medium",
    created: "2026-10-15 10:00", updated: "2026-11-01 10:00",
    first_response_at: "2026-10-16 10:00", resolved_date: "2026-11-01",
    assignee: "Senaiy team", assignee_role: "support",
    agent_works_in: ["app-crm"], agent_reports_to: "fahad", agent_avatar: "group-quote-assistant",
    agent_needs_approval: L("إرسال عرض سعر", "Sending a quote"),
    agent_ready: true, agent_id: "agent-group-quote",
    what: L("يُعدّ عروض أسعار رحلات المجموعات من طلب العميل.", "Drafts quotes for group trips from the customer's request."),
    attachments: [],
    history: [{ status: "new", at: "2026-10-15 10:00" }, { status: "in_progress", at: "2026-10-16 10:00" }, { status: "resolved", at: "2026-11-01 10:00" }],
  },
];
export const deployments: Deployment[] = [];

// ---------- Agents (§13.6 / Phase-4 §2) — each with its OWN config ----------
const RATE = L("60 طلبًا / دقيقة", "60 requests / minute");
const CREATIVITY = { low: L("منخفضة", "Low"), balanced: L("متوازنة", "Balanced"), high: L("عالية", "High") };
export const agents: Agent[] = [
  // ===== 6 core agents (U5 §4.1). ServeFast core agents show their ServeFast job title as `name`,
  // with the core name under it (`core_name`). Partner/Field aren't used in ServeFast → not offered to Rihlat. =====
  { id: "agent-sales", name: L("مستشار المبيعات", "Sales Consultant"), core_name: L("وكيل المبيعات", "Sales Agent"), mode: "reactive", works_in: ["app-crm", "app-omnichannel"],
    desc: L("يتولّى العميل قبل الشراء: يجيب ويوصي ويؤهّل ويأخذ الطلب، ثم يتابع حتى تُغلق الصفقة.", "Handles customers before they buy: answers, recommends, qualifies and takes the request, then follows up until the deal closes."),
    skills: [L("توصية الخدمة", "Service recommendation"), L("تأهيل العملاء", "Lead qualification"), L("إعداد العروض", "Quote preparation")],
    functions: [L("قراءة العملاء المحتملين", "Read leads"), L("إعداد عرض سعر", "Prepare a quote"), L("متابعة العميل", "Follow up")],
    files: ["catalogue.pdf", "pricing.md", "icp.pdf"],
    provider: "Anthropic", model: "claude-3.5-sonnet", rate_limit: RATE, instructions_kind: "static",
    character: L("مقنع ومنظّم، يوصي بالخدمة الأنسب ويوضّح قيمتها.", "Persuasive and organised, recommends the right service and spells out its value."), creativity: CREATIVITY.balanced,
    instructions: [L("أهّل العميل قبل إعداد العرض.", "Qualify the lead before quoting."), L("أرفق سبب التوصية.", "Attach the reason for the recommendation."), L("تابِع كل عميل لم يُغلق.", "Follow up every open lead.")],
    human_in_loop: [{ action: L("إرسال عرض للعميل", "Sending a quote to the customer"), approver: "Fahad Al-Qahtani" }],
    ft_price: 937.5, ft_allowance: 3000, is_hired: true, hired_plan_key: "on_call", reports_to: "fahad", credits_used: 420, status: "active", overtime_credits: 0, usage_daily: [18, 22, 25, 20, 15, 12, 24, 23, 21, 19, 26, 22, 14, 20, 24, 23, 25, 21, 24, 22] },
  { id: "agent-customer-service", name: L("موظّف خدمة العملاء", "Customer Service Officer"), core_name: L("وكيل خدمة العملاء", "Customer Service Agent"), mode: "reactive", works_in: ["app-crm", "app-omnichannel", "app-service-management"],
    desc: L("يتولّى العميل بعد الشراء: الطلبات والشكاوى والمتابعة والتذكيرات والمرتجعات واستبيان الرضا.", "Handles customers after they buy: requests, complaints, follow-up, reminders, returns and the satisfaction survey."),
    skills: [L("ردود سريعة", "Quick replies"), L("معالجة الشكاوى", "Complaint handling"), L("استبيان الرضا", "Satisfaction survey")],
    functions: [L("قراءة المحادثات", "Read conversations"), L("إرسال رد", "Send a reply"), L("فتح تذكرة", "Open a ticket")],
    files: ["brand-voice.pdf", "refund-policy.md", "faq.md"],
    provider: "OpenAI", model: "gpt-4o", rate_limit: RATE, instructions_kind: "dynamic",
    character: L("ودود وموجز، يعكس نبرة رحلات ويعتذر بلباقة.", "Warm and concise, mirrors Rihlat's voice, apologises gracefully."), creativity: CREATIVITY.balanced,
    instructions: [L("حيِّ العميل باسمه.", "Greet the customer by name."), L("أجب خلال رسالتين.", "Answer within two messages."), L("طبّق سياسة الاسترجاع حرفيًا.", "Apply the refund policy exactly."), L("صعّد المبالغ فوق 50,000 ر.س.", "Escalate amounts above SAR 50,000.")],
    human_in_loop: [{ action: L("إرسال رد استرجاع", "Sending a refund reply"), approver: "Nora Al-Harbi" }],
    ft_price: 1125, ft_allowance: 3500, is_hired: true, hired_plan_key: "on_call", reports_to: "nora", credits_used: 610, status: "active", overtime_credits: 0, usage_daily: [24, 27, 31, 28, 22, 18, 33, 35, 30, 29, 34, 26, 20, 31, 38, 36, 33, 30, 42, 43] },
  { id: "agent-operations", name: L("مراقب العمليات", "Operations Monitor"), core_name: L("وكيل العمليات", "Operations Agent"), mode: "proactive", works_in: ["app-ticket-management", "app-service-management"],
    desc: L("يعمل في الخلفية فقط: الإسناد والمواعيد والتصعيد والتنبيهات والتقارير والملخّصات. لا يحادث أحدًا خارج الشركة.", "Works in the background only: assignment, deadlines, escalation, alerts, reports and summaries. It never talks to anyone outside the company."),
    skills: [L("الإسناد", "Assignment"), L("مراقبة SLA", "SLA monitoring"), L("التصعيد", "Escalation")],
    functions: [L("قراءة المؤقتات", "Read timers"), L("إسناد لفريق", "Assign to a team"), L("إرسال تنبيه", "Send an alert")],
    files: ["sla-policies.pdf", "escalation-tree.md"],
    provider: "OpenAI", model: "gpt-4o", rate_limit: RATE, instructions_kind: "dynamic",
    character: L("يقظ ودقيق، يتحرّك قبل فوات الوقت.", "Vigilant and precise, acts before time runs out."), creativity: CREATIVITY.low,
    instructions: [L("أسند كل تذكرة حسب الاختصاص.", "Assign every ticket by specialty."), L("نبّه عند 80% من المهلة.", "Warn at 80% of the deadline."), L("صعّد عند 95%.", "Escalate at 95%.")],
    human_in_loop: [{ action: L("تصعيد إلى مدير", "Escalating to a manager"), approver: "Sara Al-Otaibi" }],
    ft_price: 937.5, ft_allowance: 3000, is_hired: true, hired_plan_key: "part_time", reports_to: "nora", credits_used: 980, status: "active", overtime_credits: 0, usage_daily: [42, 48, 51, 46, 38, 30, 52, 55, 49, 47, 53, 50, 36, 48, 56, 54, 51, 49, 62, 63] },
  { id: "agent-matching", name: L("مدقّق المستندات", "Document Auditor"), core_name: L("وكيل المطابقة", "Matching Agent"), mode: "proactive", works_in: ["app-service-management"],
    desc: L("يطابق صورة أو مستندًا مع المطلوب (متطلّب أو أمر شراء أو قائمة تحقّق أو مواصفة). يعمل خلف الوكلاء الآخرين.", "Checks a photo or document against what's required (a requirement, purchase order, checklist or specification). It works behind the other agents."),
    skills: [L("مطابقة المستندات", "Document matching"), L("قراءة ضوئية", "OCR"), L("فحص المتطلّبات", "Requirement checks")],
    functions: [L("قراءة المستند", "Read the document"), L("مطابقة المتطلّبات", "Match requirements"), L("رفع علم نقص", "Flag a gap")],
    files: ["requirements.pdf", "checklist.md"],
    provider: "Anthropic", model: "claude-3.5-sonnet", rate_limit: RATE, instructions_kind: "static",
    character: L("دقيق وصارم، لا يمرّر مستندًا ناقصًا.", "Exacting and strict, never passes an incomplete document."), creativity: CREATIVITY.low,
    instructions: [L("طابِق كل مستند مع متطلّبات نوع الطلب.", "Match every document against the request type's requirements."), L("ارفع ما ينقص بوضوح.", "Flag anything missing clearly.")],
    human_in_loop: [{ action: L("رفض مستند عميل", "Rejecting a customer document"), approver: "Nora Al-Harbi" }],
    ft_price: 750, ft_allowance: 2500, is_hired: false, credits_used: 0 },
  { id: "agent-partner", name: L("وكيل علاقات الشركاء", "Partner Relations Agent"), mode: "reactive", works_in: ["app-partner-portal"],
    desc: L("يتعامل مع المورّدين والمقاولين والاستشاريين وملّاك العقارات عبر واتساب وبوابة الشركاء.", "Deals with suppliers, contractors, consultants and property owners on WhatsApp and the partner portal."),
    skills: [L("تنسيق الشركاء", "Partner coordination"), L("متابعة العقود", "Contract follow-up"), L("جمع المستندات", "Document collection")],
    functions: [L("قراءة رسائل الشركاء", "Read partner messages"), L("إرسال طلب", "Send a request"), L("تحديث سجل الشريك", "Update the partner record")],
    files: ["partner-terms.md", "onboarding.pdf"],
    provider: "OpenAI", model: "gpt-4o", rate_limit: RATE, instructions_kind: "dynamic",
    character: L("مهني ومنظّم، يحافظ على علاقات طويلة الأمد.", "Professional and organised, keeps long-term relationships warm."), creativity: CREATIVITY.balanced,
    instructions: [L("ردّ على الشركاء خلال ساعة.", "Reply to partners within an hour."), L("سجّل كل اتفاق.", "Log every agreement.")],
    human_in_loop: [{ action: L("اعتماد اتفاق شريك", "Approving a partner agreement"), approver: "Sara Al-Otaibi" }],
    ft_price: 1000, ft_allowance: 3000, is_hired: false, credits_used: 0 },
  { id: "agent-field", name: L("وكيل الفرق الميدانية", "Field Team Agent"), mode: "reactive", works_in: ["app-field-ops"],
    desc: L("ينسّق الفرق خارج المكتب (فرق المواقع والفنيون ومندوبو المبيعات والسائقون) عبر تيليجرام: يرسل الخطة وأوامر العمل، ويسجّل ما يرسلونه من رسائل وصور.", "Coordinates teams working outside the office on Telegram: sends the plan and work orders, and records the messages and photos they send back."),
    skills: [L("أوامر العمل", "Work orders"), L("تتبّع ميداني", "Field tracking"), L("توثيق بالصور", "Photo logging")],
    functions: [L("إرسال خطة اليوم", "Send the day's plan"), L("استلام تحديث ميداني", "Receive a field update"), L("تسجيل صورة", "Log a photo")],
    files: ["routes.md", "work-order-template.pdf"],
    provider: "OpenAI", model: "gpt-4o-mini", rate_limit: RATE, instructions_kind: "dynamic",
    character: L("عملي وواضح، يختصر التعليمات للميدان.", "Practical and clear, keeps instructions short for the field."), creativity: CREATIVITY.low,
    instructions: [L("أرسل أمر العمل مع الموقع.", "Send the work order with the location."), L("اطلب صورة عند الإغلاق.", "Ask for a photo on completion.")],
    human_in_loop: [{ action: L("تغيير خطة فريق", "Changing a team's plan"), approver: "Sara Al-Otaibi" }],
    ft_price: 900, ft_allowance: 3000, is_hired: false, credits_used: 0 },
  // ===== 3 Sada · EchoSM agents (same name in every package). Market Analyst isn't offered to a ServeFast client. =====
  { id: "agent-graphic", name: L("مصمّم جرافيك", "Graphic Designer"), mode: "reactive", works_in: ["app-content", "app-publish"],
    desc: L("يصمّم المنشورات والصور والكاروسيل والفيديو بالهوية البصرية للعلامة.", "Designs posts, images, carousels and videos in the brand's visual identity."),
    skills: [L("تصميم المنشورات", "Post design"), L("الهوية البصرية", "Visual identity"), L("قوالب الفيديو", "Video templates")],
    functions: [L("قراءة الحملة", "Read the campaign"), L("إنشاء تصميم", "Create a design"), L("تصدير الأصول", "Export assets")],
    files: ["brand-kit.pdf", "templates.md"],
    provider: "OpenAI", model: "gpt-4o", rate_limit: RATE, instructions_kind: "dynamic",
    character: L("مبدع ومنضبط بالهوية، يلتزم بألوان العلامة وخطوطها.", "Creative but on-brand, sticks to the brand's colours and fonts."), creativity: CREATIVITY.high,
    instructions: [L("التزم بالهوية البصرية.", "Stay within the visual identity."), L("جهّز المقاسات لكل قناة.", "Prepare sizes for each channel.")],
    human_in_loop: [{ action: L("نشر تصميم", "Publishing a design"), approver: "Layla Hassan" }],
    ft_price: 1500, ft_allowance: 4000, is_hired: false, credits_used: 0 },
  { id: "agent-social", name: L("مسؤول التواصل الاجتماعي", "Social Media Officer"), mode: "reactive", works_in: ["app-content", "app-publish"],
    desc: L("يدير التعليقات والتفاعل، ويمرّر المهتمّين إلى وكيل المبيعات، ويكتب وصف المنتجات.", "Manages comments and engagement, passes interested people to the Sales Agent, and writes product descriptions."),
    skills: [L("إدارة التفاعل", "Engagement"), L("وصف المنتجات", "Product copy"), L("تمرير العملاء", "Lead hand-off")],
    functions: [L("قراءة التعليقات", "Read comments"), L("الرد على تعليق", "Reply to a comment"), L("تمرير للمبيعات", "Pass to sales")],
    files: ["tone-guide.md", "product-copy.pdf"],
    provider: "Anthropic", model: "claude-3.5-haiku", rate_limit: RATE, instructions_kind: "dynamic",
    character: L("سريع ولبق، يحوّل التفاعل إلى فرص.", "Quick and tactful, turns engagement into opportunities."), creativity: CREATIVITY.balanced,
    instructions: [L("ردّ على كل تعليق خلال 15 دقيقة.", "Reply to every comment within 15 minutes."), L("مرّر المهتمّ للمبيعات.", "Pass an interested person to sales.")],
    human_in_loop: [{ action: L("نشر رد عام", "Posting a public reply"), approver: "Layla Hassan" }],
    ft_price: 900, ft_allowance: 3000, is_hired: false, credits_used: 0 },
  { id: "agent-market", name: L("محلّل السوق", "Market Analyst"), mode: "proactive", works_in: ["app-echosm"],
    desc: L("يقارن الأسعار والطلب والعرض ليوصي بوجهة الحملات.", "Compares prices, demand and supply to recommend where campaigns should go."),
    skills: [L("تحليل الأسعار", "Price analysis"), L("قياس الطلب", "Demand sensing"), L("توصية الحملات", "Campaign targeting")],
    functions: [L("قراءة بيانات السوق", "Read market data"), L("بناء مقارنة", "Build a comparison"), L("اقتراح وجهة حملة", "Suggest a campaign target")],
    files: ["market-feeds.md"],
    provider: "Anthropic", model: "claude-3.5-sonnet", rate_limit: RATE, instructions_kind: "dynamic",
    character: L("تحليلي، يربط الأرقام بتوصية واضحة.", "Analytical, ties numbers to a clear recommendation."), creativity: CREATIVITY.balanced,
    instructions: [L("حدّث المقارنة أسبوعيًا.", "Refresh the comparison weekly."), L("أرفق دليلًا لكل توصية.", "Attach evidence for each recommendation.")],
    human_in_loop: [{ action: L("توجيه ميزانية حملة", "Directing a campaign budget"), approver: "Layla Hassan" }],
    ft_price: 1100, ft_allowance: 3500, is_hired: false, credits_used: 0 },
  // ===== 2 Saqr agents (offered only once Saqr is in the plan). =====
  { id: "agent-performance", name: L("محلّل الأداء", "Performance Analyst"), mode: "proactive", works_in: ["app-saqr"],
    desc: L("يراقب مؤشرات الأداء، ويكشف الانحرافات، ويحدّث التوقّعات، ويكتب تقرير الأداء الشهري.", "Watches the KPIs, detects deviations, updates forecasts and writes the monthly performance report."),
    skills: [L("مراقبة المؤشرات", "KPI monitoring"), L("كشف الانحراف", "Deviation detection"), L("تقرير الأداء", "Performance reporting")],
    functions: [L("قراءة المؤشرات", "Read KPIs"), L("تحديث التوقّع", "Update a forecast"), L("إنشاء تقرير", "Create a report")],
    files: ["kpi-tree.pdf", "forecast-model.md"],
    provider: "OpenAI", model: "gpt-4o", rate_limit: RATE, instructions_kind: "dynamic",
    character: L("تحليلي ومنضبط، يفصل الإشارة عن الضجيج.", "Analytical and disciplined, separates signal from noise."), creativity: CREATIVITY.low,
    instructions: [L("نبّه عند انحراف مؤشر.", "Alert on a KPI deviation."), L("اكتب التقرير الشهري.", "Write the monthly report.")],
    human_in_loop: [{ action: L("نشر تقرير الأداء", "Publishing the performance report"), approver: "Zeina Mohamed" }],
    ft_price: 1125, ft_allowance: 3000, is_hired: false, credits_used: 0 },
  { id: "agent-governance", name: L("مستشار الحوكمة", "Governance Advisor"), mode: "proactive", works_in: ["app-saqr"],
    desc: L("يقارن الأداء بالخطة المعتمدة، ويقترح إجراءات حوكمة، ويتابع ما اعتُمد منها.", "Compares performance with the approved plan, proposes governance actions, and follows up on the ones that were approved."),
    skills: [L("مقارنة بالخطة", "Plan comparison"), L("إجراءات الحوكمة", "Governance actions"), L("متابعة القرارات", "Decision follow-up")],
    functions: [L("قراءة الخطة", "Read the plan"), L("اقتراح إجراء", "Propose an action"), L("متابعة قرار", "Follow up a decision")],
    files: ["governance-policy.pdf", "decisions-log.md"],
    provider: "Anthropic", model: "claude-3.5-sonnet", rate_limit: RATE, instructions_kind: "static",
    character: L("منهجي ومحايد، يربط كل إجراء بالخطة.", "Methodical and neutral, ties every action to the plan."), creativity: CREATIVITY.low,
    instructions: [L("قارن الأداء بالخطة شهريًا.", "Compare performance with the plan monthly."), L("تابِع كل قرار معتمد.", "Follow up every approved decision.")],
    human_in_loop: [{ action: L("رفع إجراء حوكمة", "Raising a governance action"), approver: "Zeina Mohamed" }],
    ft_price: 937.5, ft_allowance: 2500, is_hired: false, credits_used: 0 },
  // Custom agent our team built for Rihlat (REQ-1035) — keeps "Built for you".
  { id: "agent-group-quote", name: L("مساعد عروض المجموعات", "Group Quote Assistant"), mode: "reactive", works_in: ["app-crm"],
    desc: L("يُعدّ عروض أسعار رحلات المجموعات من طلب العميل، جاهزة لمراجعة المبيعات.", "Drafts group-trip quotes from the customer's request, ready for sales review."),
    skills: [L("تسعير المجموعات", "Group pricing"), L("بناء العروض", "Quote building"), L("مطابقة الباقات", "Package matching")],
    functions: [L("قراءة الطلب", "Read the request"), L("حساب السعر", "Compute the price"), L("إنشاء عرض", "Create a quote")],
    files: ["group-rates.pdf", "supplier-terms.md"],
    provider: "OpenAI", model: "gpt-4o", rate_limit: RATE, instructions_kind: "dynamic",
    character: L("دقيق مع الأرقام، يوضّح افتراضات كل عرض.", "Precise with numbers, spells out each quote's assumptions."), creativity: CREATIVITY.balanced,
    instructions: [L("اطلب حجم المجموعة والتواريخ.", "Ask for group size and dates."), L("طبّق أسعار المورّدين السارية.", "Apply current supplier rates."), L("اترك العرض لمراجعة المبيعات.", "Leave the quote for sales to review.")],
    human_in_loop: [{ action: L("إرسال عرض للعميل", "Sending a quote to the customer"), approver: "Fahad Al-Qahtani" }],
    ft_price: 900, ft_allowance: 10000, is_hired: false, credits_used: 0, is_custom: true },
];


// ---------- Marketplace (§13.7) ----------
// The real catalogue (R1 §4). Prices = Tier-1 USD × 1.2 (monthly) × 3.75 SAR. Add-ons: USD × 1.2 × 3.75.
export const marketplace: MarketplaceItem[] = [
  // Industry packages (each includes the common core: Omnichannel, Ticket, CRM). Descriptions + who-for: U3 §1.1 / §5.3.
  { id: "mk-servefast", name: L("ServeFast", "ServeFast"), group: "industry", logo_key: "servefast",
    desc: L("لشركات الخدمات: كل طلب عميل يسير في مسار واحد، من أول رسالة إلى إغلاق التذكرة.", "For service companies: every customer request follows one path, from the first message to the closed ticket."),
    headline: L("كل طلب، كل وعد، وكل عميل في مكان واحد.", "Every request, promise and customer in one place."),
    description: L("4 تطبيقات تتشارك عملاءك وفريقك ومستويات خدمتك.", "4 apps that share your customers, your team and your service levels."),
    app_ids: ["ca-omni", "ca-ticket", "ca-crm", "ca-service"], monthly_price: 652.50, subscribed: true,
    who_for: [L("فرق الخدمة التي تتعامل مع طلبات كثيرة", "Service teams who handle many requests"), L("المدراء الذين يريدون طابورًا واحدًا واتفاقيات خدمة واضحة", "Managers who want one queue and clear SLAs"), L("الشركات التي تستبدل صناديق البريد والجداول المتفرقة", "Companies replacing scattered inboxes and spreadsheets")] },
  { id: "mk-hotelswave-basic", name: L("HotelsWave الأساسية", "HotelsWave Basic"), group: "industry", logo_key: "hotels-wave",
    desc: L("للفنادق: الحجوزات والغرف والتدبير الفندقي ومكتب الاستقبال على نظام واحد.", "For hotels: bookings, rooms, housekeeping and the front desk on one system."),
    app_ids: ["ca-omni", "ca-ticket", "ca-crm", "ca-booking", "ca-housekeeping", "ca-frontdesk"], monthly_price: 981.00, subscribed: false,
    who_for: [L("الفنادق المستقلة والمجموعات الصغيرة", "Independent hotels and small groups"), L("فرق الاستقبال والتدبير الفندقي", "Front-desk and housekeeping teams"), L("المنشآت التي تترك الورق والحجز الهاتفي", "Properties moving off paper and phone bookings")] },
  { id: "mk-hotelswave-adv", name: L("HotelsWave المتقدمة", "HotelsWave Advanced"), group: "industry", logo_key: "hotels-wave",
    desc: L("كل ما في الأساسية، مع إدارة Booking.com وبقية القنوات من مكان واحد، وأسعار تتبع الطلب والموسم.", "Everything in Basic, plus Booking.com and the other channels run from one place, and prices that follow demand and season."),
    app_ids: ["ca-omni", "ca-ticket", "ca-crm", "ca-booking", "ca-housekeeping", "ca-frontdesk", "ca-channel", "ca-dynpricing", "ca-cashier", "ca-pos", "ca-hr", "ca-inventory"], monthly_price: 1647.00, subscribed: false,
    who_for: [L("الفنادق التي تبيع على Booking.com وقنوات أخرى", "Hotels selling on Booking.com and other channels"), L("مدراء الإيرادات الذين يسعّرون حسب الطلب", "Revenue managers who price by demand"), L("المجموعات التي تحتاج المحاسبة ونقاط البيع والموارد البشرية في مكان واحد", "Groups that need accounting, POS and HR in one place")] },
  { id: "mk-orderfast", name: L("OrderFast", "OrderFast"), group: "industry", logo_key: "orderfast",
    desc: L("للتجزئة والتوزيع: الطلبات والمخزون والتوصيل والمشتريات في تدفّق واحد.", "For retail and distribution: orders, stock, delivery and purchasing in one flow."),
    app_ids: ["ca-omni", "ca-ticket", "ca-crm", "ca-orders", "ca-inventory-wh", "ca-delivery", "ca-purchasing", "ca-catalogue", "ca-returns", "ca-pos"], monthly_price: 1449.00, subscribed: false,
    who_for: [L("تجار التجزئة والموزّعون", "Retailers and distributors"), L("فرق العمليات التي تتابع المخزون والتوصيل", "Operations teams tracking stock and delivery"), L("الأعمال التي تبيع عبر المتجر وعبر الإنترنت", "Businesses selling across counter and online")] },
  { id: "mk-shipfast", name: L("ShipFast", "ShipFast"), group: "industry", logo_key: "shipfast",
    desc: L("للنقل واللوجستيات: من أمر النقل إلى إثبات التسليم والفاتورة.", "For transport and logistics: from the transport order to proof of delivery and the invoice."),
    app_ids: ["ca-omni", "ca-ticket", "ca-crm", "ca-transport", "ca-dispatch", "ca-ratecards", "ca-tracking", "ca-collection", "ca-carrier", "ca-fleet", "ca-drivers"], monthly_price: 1737.00, subscribed: false,
    who_for: [L("شركات النقل واللوجستيات", "Transport and logistics companies"), L("فرق التشغيل والإرسال", "Dispatch and operations teams"), L("الأساطيل التي تفوتر لكل عملية تسليم", "Fleets that bill per delivery")] },
  // Complementary packages (run on top of an industry package)
  { id: "mk-saqr", name: L("سَقر", "Saqr"), group: "complementary", logo_key: "saqr",
    desc: L("ضع استراتيجيتك، وقِس مؤشراتك، وتابع كل شيء لحظة بلحظة: خمسة تطبيقات، لكلٍّ مهمة واضحة.", "Set your strategy, measure your KPIs and follow everything as it happens: five apps, each with one clear job."),
    app_ids: ["ca-boslah", "ca-mizan", "ca-marsad", "ca-hawkama", "ca-saqr-bi"], monthly_price: 675.00, subscribed: false,
    who_for: [L("مكاتب الاستراتيجية والأداء", "Strategy and performance offices"), L("فرق القيادة التي تراجع المؤشرات شهريًا", "Leadership teams who review KPIs monthly"), L("المنشآت التي ترفع تقاريرها إلى مجلس إدارة", "Organisations that report to a board")] },
  { id: "mk-sada", name: L("صدى", "Sada"), group: "complementary", logo_key: "sada",
    desc: L("خطّط الحملات، واكتب المحتوى بصوت علامتك، وانشر ما اعتُمد فقط.", "Plan campaigns, write content in your brand's voice and publish only what's approved."),
    app_ids: ["app-content", "app-publish"], monthly_price: 540.00, subscribed: true,
    who_for: [L("فرق التسويق والمحتوى", "Marketing and content teams"), L("العلامات التي تحافظ على صوت واحد عبر القنوات", "Brands keeping one voice across channels"), L("الفرق التي تحتاج اعتمادًا قبل النشر", "Teams that need approval before publishing")] },
  { id: "mk-complai", name: L("قَبول", "ComplAI"), group: "complementary", logo_key: "complai",
    desc: L("جاهز للتدقيق في أي يوم: يقيس موقعك من الأطر التي يلزمك الالتزام بها، ويحفظ الأدلة في مكانها، ويحوّل كل فجوة إلى خطة تُتابَع حتى تُغلق.", "Audit-ready on any day: it measures where you stand against the frameworks you must meet, keeps the evidence in place, and turns every gap into a plan tracked until it closes."),
    app_ids: ["ca-frameworks", "ca-evidence", "ca-remediation", "ca-auditready"], monthly_price: 607.50, subscribed: false,
    who_for: [L("فرق الامتثال والمخاطر", "Compliance and risk teams"), L("المنشآت التي تواجه تدقيقًا أو شهادات", "Organisations facing audits and certifications"), L("القادة الذين يحتاجون الأدلة جاهزة عند الطلب", "Leaders who need evidence ready on demand")] },
  { id: "mk-rihla", name: L("رحلة", "Rihla"), group: "complementary", logo_key: "rihla",
    desc: L("شاهد رحلة العميل الحقيقية بعيون عملائك، عبر متسوّق خفي أو بيانات سلوكية، وعالج الاحتكاك قبل أن يغادروا.", "See the real customer journey through your customers' eyes, through a mystery shopper or behavioural data, and fix friction before they leave."),
    app_ids: ["ca-measure", "ca-results", "ca-journey", "ca-survey"], monthly_price: 607.50, subscribed: false,
    who_for: [L("فرق تجربة العميل", "Customer-experience teams"), L("العلامات التي تفقد عملاءها بسبب الاحتكاك", "Brands losing customers to friction"), L("الفرق التي تدير برامج المتسوّق الخفي أو رحلة العميل", "Teams running mystery-shopper or journey programmes")] },
  { id: "mk-sabq", name: L("سبق", "Sabq"), group: "complementary", logo_key: "innovationos",
    desc: L("حوّل أفكار الموظفين والشركاء إلى مبادرات تُنجَز، مع قياس أثرها.", "Turn ideas from employees and partners into initiatives that get done, with their impact measured."),
    app_ids: ["ca-challenges", "ca-ideabank", "ca-ideaeval", "ca-initiatives"], monthly_price: 607.50, subscribed: false,
    who_for: [L("مكاتب الابتكار والاستراتيجية", "Innovation and strategy offices"), L("المنشآت التي تجمع الأفكار من الموظفين والشركاء", "Organisations gathering ideas from staff and partners"), L("الفرق التي تحوّل الأفكار إلى مبادرات مقيسة", "Teams turning ideas into measured initiatives")] },
  // Add-on apps (full price, no tier discount)
  { id: "mk-quotation", name: L("إدارة عروض الأسعار", "Quotation Management"), group: "addon", logo_key: "quotation", desc: L("جهّز عروض الأسعار، أرسلها، احصل على اعتمادها، وحوّل العرض المعتمد إلى فاتورة.", "Prepare quotes, send them, get them approved, and turn an approved quote into an invoice."), app_ids: [], monthly_price: 67.50, subscribed: true },
  { id: "mk-contracts", name: L("إدارة العقود", "Contracts Management"), group: "addon", logo_key: "contract-management", desc: L("تتابع الاتفاقيات وتواريخ تجديدها، فلا ينتهي عقد دون أن تلاحظ.", "Tracks agreements and their renewal dates, so no contract expires unnoticed."), app_ids: [], monthly_price: 135.00, subscribed: false },
  { id: "mk-hr", name: L("إدارة الموارد البشرية", "HR Management"), group: "addon", logo_key: "hrm", desc: L("ملفات الموظفين والإجازات والحضور.", "Employee files, leave and attendance."), app_ids: [], monthly_price: 135.00, subscribed: false },
  { id: "mk-payroll", name: L("الرواتب", "Payroll"), group: "addon", logo_key: "payroll", desc: L("تشغيل الرواتب، مرتبطًا بالحضور والعقود.", "Payroll runs, linked to attendance and contracts."), app_ids: [], monthly_price: 135.00, subscribed: false },
  { id: "mk-inventory", name: L("المخزون والمشتريات", "Inventory and Purchasing"), group: "addon", logo_key: "inventory-procurement", desc: L("المواد والمشتريات مرتبطة بخدماتك، فتتّضح التكلفة والربح.", "Materials and purchases linked to your services, so cost and profit are clear."), app_ids: [], monthly_price: 135.00, subscribed: false },
  { id: "mk-accounting", name: L("الإدارة المحاسبية", "Accounting"), group: "addon", logo_key: "accounting-management", desc: L("الحسابات والقيود والفواتير، وكل فاتورة مرتبطة بالخدمة التي أنتجتها.", "Accounts, entries and invoices, each invoice linked to the service that produced it."), app_ids: [], monthly_price: 202.50, subscribed: false },
];

// Apps that make up a package (shown on its marketplace card with their logos) — not the client's own apps.
export const catalogApps: CatalogApp[] = [
  // Core apps shared by the industry packages (U3 §1.1 ServeFast)
  { id: "ca-omni", name: L("إدارة القنوات", "Omnichannel Management"), logo_key: "omnichannel", desc: L("كل قناة في صندوق وارد واحد، مرتبطة بالحالة نفسها.", "Every channel in one inbox, linked to the same case."),
    summary: L("كل قنواتك في صندوق واحد.", "All your channels in one inbox."),
    benefits: [L("لا رسالة تضيع أو يُرد عليها مرتين", "No message missed or answered twice"), L("حوّل المحادثة إلى فرصة أو تذكرة", "Turn a chat into a lead or ticket"), L("ردود جاهزة توحّد إجاباتك", "Quick replies keep answers consistent")] },
  { id: "ca-ticket", name: L("إدارة التذاكر", "Ticket Management"), logo_key: "ticket-management", desc: L("كل طلب له نوع وأولوية ووقت استحقاق ومالك واحد.", "Every request gets a type, a priority, a due time and one owner."),
    summary: L("كل طلب بموعد واضح.", "Every request with a clear deadline."),
    benefits: [L("عدّاد ظاهر على كل تذكرة", "A visible countdown on every ticket"), L("مراحل واضحة من الرد حتى الإغلاق", "Clear stages, from reply to closure"), L("التذاكر المتأخرة تُصعَّد تلقائيًا", "Late tickets escalate automatically")] },
  { id: "ca-crm", name: L("إدارة علاقات العملاء", "CRM"), logo_key: "crm", desc: L("سجل واحد لجهات الاتصال والشركات والفرص والصفقات.", "One record of contacts, companies, opportunities and deals."),
    summary: L("كل عملائك وصفقاتك في مكان واحد.", "Every customer and deal in one place."),
    benefits: [L("خط مبيعاتك مرحلة بمرحلة", "See your pipeline stage by stage"), L("لا متابعة تُنسى", "Follow-ups are never forgotten"), L("عروض من قوالبك الخاصة", "Proposals from your own templates")] },
  { id: "ca-service", name: L("إدارة الخدمات", "Service Management"), logo_key: "service-management", desc: L("خدماتك وكيف تُقدَّم كل واحدة منها.", "Your services and how each one is delivered."),
    summary: L("لكل خدمة خطواتها.", "Each service with its own steps."),
    benefits: [L("الخطوات الصحيحة لكل خدمة", "The right steps for every service"), L("المستندات تُجمع مسبقًا", "Documents collected up front"), L("اعرف أي الخدمات تلتزم بموعدها", "See which services run on time")] },
  // Shared modules
  { id: "ca-pos", name: L("نقاط البيع", "Point of sale"), desc: L("البيع عند الطاولة والمنافذ، مرتبطًا بالمخزون.", "Sell at the counter and in outlets, linked to stock.") },
  { id: "ca-hr", name: L("الموارد البشرية", "HR"), logo_key: "hrm", desc: L("ملفات الموظفين والإجازات والحضور.", "Employee files, leave and attendance.") },
  { id: "ca-inventory", name: L("المخزون", "Inventory"), logo_key: "inventory-procurement", desc: L("المخزون والإمدادات عبر مواقعك.", "Stock and supplies across your locations.") },
  // HotelsWave Basic
  { id: "ca-booking", name: L("محرّك الحجز والغرف", "Booking engine and rooms"), desc: L("الإتاحة والأسعار والحجوزات.", "Availability, rates and reservations.") },
  { id: "ca-housekeeping", name: L("التدبير الفندقي", "Housekeeping"), desc: L("حالة الغرف ومهام التنظيف.", "Room status and cleaning tasks.") },
  { id: "ca-frontdesk", name: L("مكتب الاستقبال", "Front desk"), desc: L("تسجيل الدخول والخروج.", "Check-in and check-out.") },
  // HotelsWave Advanced
  { id: "ca-channel", name: L("مدير القنوات", "Channel manager"), desc: L("Booking.com وقنوات بيعك الأخرى تُدار من شاشة واحدة.", "Booking.com and your other sales channels, managed from one screen.") },
  { id: "ca-dynpricing", name: L("التسعير الديناميكي", "Dynamic pricing"), desc: L("أسعار تتبع الطلب والموسم تلقائيًا.", "Prices that follow demand and season automatically.") },
  { id: "ca-cashier", name: L("المحاسبة والصندوق", "Accounting and cashier"), desc: L("الصندوق اليومي والحسابات والدفاتر في مكان واحد.", "Daily cashier, accounts and the books in one place.") },
  // OrderFast
  { id: "ca-orders", name: L("الطلبات", "Orders"), desc: L("كل طلب من الإنشاء إلى التنفيذ في تدفّق واحد.", "Every order from placement to fulfilment in one flow.") },
  { id: "ca-inventory-wh", name: L("المخزون والمستودعات", "Inventory and warehouses"), logo_key: "inventory-procurement", desc: L("مستويات المخزون عبر مستودعاتك، محدّثة دائمًا.", "Stock levels across your warehouses, always current.") },
  { id: "ca-delivery", name: L("التوصيل والشحن", "Delivery and shipping"), desc: L("أرسِل وتتبّع وأكّد كل عملية توصيل.", "Dispatch, track and confirm every delivery.") },
  { id: "ca-purchasing", name: L("المشتريات والموردون", "Purchasing and suppliers"), desc: L("أوامر الشراء والموردون خلفها.", "Purchase orders and the suppliers behind them.") },
  { id: "ca-catalogue", name: L("كتالوج المنتجات", "Product catalogue"), desc: L("منتجاتك وأسعارها وتنويعاتها في كتالوج واحد.", "Your products, prices and variants in one catalogue.") },
  { id: "ca-returns", name: L("المرتجعات والاستبدال", "Returns and exchanges"), desc: L("تعامل مع المرتجعات والاستبدال دون فقد الخيط.", "Handle returns and exchanges without losing the thread.") },
  // ShipFast
  { id: "ca-transport", name: L("أوامر النقل", "Transport orders"), desc: L("كل شحنة من الطلب إلى التسليم كأمر واحد.", "Every shipment from request to delivery as one order.") },
  { id: "ca-dispatch", name: L("العمليات والإرسال", "Operations and dispatch"), desc: L("أسنِد الحمولات إلى المركبات والسائقين وتابع حركتها.", "Assign loads to vehicles and drivers and watch them move.") },
  { id: "ca-ratecards", name: L("التسعير وبطاقات الأسعار", "Pricing and rate cards"), desc: L("سعّر من بطاقات أسعار تناسب المسار والوزن والخدمة.", "Quote from rate cards that match lane, weight and service.") },
  { id: "ca-tracking", name: L("التتبّع وإثبات التسليم", "Tracking and proof of delivery"), desc: L("تتبّع لحظي وإثبات موقّع عند الباب.", "Live tracking and a signed proof at the door.") },
  { id: "ca-collection", name: L("الفوترة والتحصيل", "Billing and collection"), desc: L("حوّل الطلبات المسلّمة إلى فواتير وحصّلها.", "Turn delivered orders into invoices and collect them.") },
  { id: "ca-carrier", name: L("شراء خدمات الناقلين", "Carrier procurement"), desc: L("ابحث عن الناقلين وقارن بينهم لكل مسار.", "Source and compare carriers for each lane.") },
  { id: "ca-fleet", name: L("الأسطول والمركبات", "Fleet and vehicles"), desc: L("مركباتك وأوراقها وصيانتها.", "Your vehicles, their papers and their maintenance.") },
  { id: "ca-drivers", name: L("السائقون والمندوبون", "Drivers and couriers"), desc: L("ملفات السائقين وإسناداتهم وأداؤهم.", "Driver profiles, assignments and performance.") },
  // Saqr — new names (U3 §1.2)
  { id: "ca-boslah", name: L("إدارة الاستراتيجية", "Strategy Management"), logo_key: "boslah", desc: L("اكتب أهداف الشركة وأسنِد كل هدف إلى إدارة أو شخص.", "Write the company's objectives and give each one to a department or person.") },
  { id: "ca-mizan", name: L("إدارة مؤشرات الأداء", "KPI Management"), logo_key: "mizan", desc: L("عرّف كل مؤشر مرة واحدة؛ يحسبه النظام ويبقيه محدّثًا على كل شاشة.", "Define each indicator once; the system calculates it and keeps it current on every screen.") },
  { id: "ca-marsad", name: L("المراقبة", "Monitoring"), logo_key: "marsad", desc: L("يراقب أرقامك وينبّهك لحظة ظهور شيء غير معتاد.", "Watches your numbers and alerts you the moment something unusual appears.") },
  { id: "ca-hawkama", name: L("الحوكمة", "Governance"), logo_key: "hawkama", desc: L("مراجعات أداء منتظمة، مع تسجيل كل قرار ومتابعته حتى يُنجَز.", "Regular performance reviews, with every decision recorded and followed until it's done.") },
  { id: "ca-saqr-bi", name: L("ذكاء الأعمال", "Business Intelligence"), logo_key: "saqr-bi", desc: L("لوحات حيّة يرى فيها كل شخص ما يخصّه، من الموظف إلى مجلس الإدارة.", "Live dashboards where each person sees what concerns them, from employee to board.") },
  // ComplAI
  { id: "ca-frameworks", name: L("الأطر والضوابط", "Frameworks and controls"), logo_key: "complai", desc: L("الأطر التي يلزمك الالتزام بها، مقسّمة إلى ضوابط يمكنك متابعتها.", "The frameworks you must meet, broken into controls you can track.") },
  { id: "ca-evidence", name: L("الأدلة", "Evidence"), desc: L("اجمع واحفظ إثبات كل ضابط في مكان واحد.", "Collect and keep the proof for each control in one place.") },
  { id: "ca-remediation", name: L("خطط المعالجة", "Remediation plans"), desc: L("حوّل كل فجوة إلى خطة لها مالك وتاريخ استحقاق.", "Turn every gap into a plan with an owner and a due date.") },
  { id: "ca-auditready", name: L("جاهزية التدقيق", "Audit readiness"), desc: L("اعرف مدى جاهزيتك للتدقيق في أي يوم.", "See how ready you are for an audit on any given day.") },
  // Rihla
  { id: "ca-measure", name: L("أدوات القياس", "Measurement tools"), logo_key: "rihla", desc: L("Clarity وHotjar وGoogle Analytics، موصولة ومقروءة في عرض واحد.", "Clarity, Hotjar and Google Analytics, connected and read in one view.") },
  { id: "ca-results", name: L("تحليل النتائج", "Results analysis"), desc: L("حوّل السلوك الخام إلى نتائج واضحة.", "Turn the raw behaviour into clear findings.") },
  { id: "ca-journey", name: L("تصميم الرحلة", "Journey design"), desc: L("ارسم رحلة العميل وأعِد تصميمها خطوة بخطوة.", "Map and redesign the customer journey step by step.") },
  { id: "ca-survey", name: L("منشئ الاستبيانات", "Survey builder"), desc: L("اسأل عملاءك الأسئلة الصحيحة واجمع الإجابات.", "Ask customers the right questions and gather the answers.") },
  // Sabq
  { id: "ca-challenges", name: L("التحديات", "Challenges"), logo_key: "innovationos", desc: L("أطلِق تحديات تدعو الأفكار حول هدف واضح.", "Run challenges that invite ideas around a clear goal.") },
  { id: "ca-ideabank", name: L("بنك الأفكار", "Idea bank"), desc: L("كل فكرة من الموظفين والشركاء محفوظة في مكان واحد.", "Every idea from staff and partners kept in one place.") },
  { id: "ca-ideaeval", name: L("تقييم الأفكار", "Idea evaluation"), desc: L("قيّم الأفكار وصفِّها بمنهجية واضحة.", "Score and shortlist ideas with a clear method.") },
  { id: "ca-initiatives", name: L("المبادرات والأثر", "Initiatives and impact"), desc: L("حوّل الأفكار المختارة إلى مبادرات وقِس أثرها.", "Turn chosen ideas into initiatives and measure their impact.") },
];

// ---------- Implementer access (§13.3) ----------
export const access: ImplementerAccess = {
  enabled: false,
  person: "Ahmad Al-Rashid — Implementation Engineer",
  what_text: L("الدخول إلى Sayr Studio على نظامك وتغيير إعداده: الهيكل والأدوار والمراحل وSLA والقنوات.", "Sign in to Sayr Studio on your system and change its setup: structure, roles, stages, SLAs and channels."),
  log: [
    { datetime: "2026-10-14 10:02", person: "Ahmad Al-Rashid", action: L("سجّل الدخول إلى Sayr Studio", "Signed in to Sayr Studio") },
    { datetime: "2026-10-14 11:15", person: "Ahmad Al-Rashid", action: L("عدّل سياسة SLA لمتابعة التأشيرات", "Changed the SLA policy Visa follow-up") },
    { datetime: "2026-10-14 12:30", person: "Ahmad Al-Rashid", action: L("سجّل الخروج", "Signed out") },
  ],
};

// ---------- Team-hours sessions (I10 §4 / §6) ----------
export const sessions: Session[] = [
  { id: "s-next", title: L("نقل جهات الاتصال من HubSpot", "Move contacts from HubSpot"), date: "2026-11-22 10:00", duration_min: 120, person: "Ahmad Al-Rashid", is_next: true, status: "confirmed", with_people: ["Ahmad Al-Rashid"] },
  { id: "s-booking", title: L("ربط نظام الحجز القديم", "Connect our old booking system"), date: "2026-11-10 10:00", duration_min: 150, person: "Ahmad Al-Rashid", rating: 5, hours_used: 2.5, request_id: "REQ-1045" },
];
/** Team hours balance (I10 §6) — 10 h bought 2 Nov 2026 (valid 12 months), 2.5 h used, 7.5 h left. */
export const team_hours: TeamHours = { bought: 10, used: 2.5, valid_until: "2027-11-02" };

// ---------- Test (§10.5) ----------
export const personas: TestPersona[] = [
  { id: "tp-1", app_id: "app-visa-portal", label: L("موظف التأشيرات", "Visa officer"), role: L("موظف", "Staff") },
  { id: "tp-2", app_id: "app-visa-portal", label: L("عميل — سعد", "Customer — Saad"), role: L("عميل", "Customer") },
  { id: "tp-3", app_id: "app-visa-portal", label: L("عميل — لمى", "Customer — Lama"), role: L("عميل", "Customer") },
];
export const scenarios: TestScenario[] = [
  { id: "ts-1", app_id: "app-visa-portal", sentence: L("يقدّم العميل طلب تأشيرة بكل المستندات", "Customer submits a visa request with all documents"), is_own_records_check: false, last_result: "passed", steps: [{ label: L("تسجيل الدخول كسعد", "Sign in as Saad"), passed: true }, { label: L("رفع المستندات", "Upload documents"), passed: true }, { label: L("إرسال الطلب", "Submit the request"), passed: true }] },
  { id: "ts-2", app_id: "app-visa-portal", sentence: L("يطلب الموظف نسخة جواز ناقصة", "Officer asks for a missing passport copy"), is_own_records_check: false, last_result: "passed", steps: [{ label: L("فتح الطلب كموظف", "Open the request as an officer"), passed: true }, { label: L("طلب نسخة الجواز", "Request the passport copy"), passed: true }, { label: L("إشعار العميل", "Notify the customer"), passed: true }] },
  { id: "ts-3", app_id: "app-visa-portal", sentence: L("يرى كل عميل طلباته فقط", "Customer sees only their own requests"), is_own_records_check: true, last_result: "failed", steps: [{ label: L("تسجيل الدخول كسعد", "Sign in as Saad"), passed: true }, { label: L("فتح الطلبات", "Open requests"), passed: true }, { label: L("عدم ظهور طلبات لمى", "Lama's requests hidden"), passed: false }] },
];

// ---------- Project documents (§10.12) ----------
export const documents: ProjectDocument[] = [
  // Supplier Contracts
  { id: "doc-sc-us", app_id: "app-supplier-contracts", group: "user_stories", title: L("قصص المستخدم", "User stories"), body: L("كمدير مشتريات، أريد تذكيرًا قبل انتهاء العقد بـ30 يومًا. معيار القبول: يُرسَل الإشعار تلقائيًا قبل 30 يومًا من تاريخ الانتهاء.", "As a procurement manager, I want a reminder 30 days before a contract ends. Acceptance: the notification is sent automatically 30 days before the end date.") },
  { id: "doc-sc-wb", app_id: "app-supplier-contracts", group: "what_built", title: L("ما تم بناؤه — مرحلة اعتماد العقود", "What was built — Approval stage for contracts"), body: L("حقل تاريخ الانتهاء، مهمة مجدولة قبل 30 يومًا، وإشعار تذكير للمسؤول.", "End-date field, a scheduled job 30 days before, and a reminder notification to the owner.") },
  { id: "doc-sc-bp", app_id: "app-supplier-contracts", group: "best_practices", title: L("أفضل الممارسات", "Best practices used"), body: L("استخدام دورة حياة قياسية للعقود وصلاحيات حسب الدور.", "A standard contract lifecycle and role-based permissions.") },
  // Visa Requests Portal
  { id: "doc-visa-us", app_id: "app-visa-portal", group: "user_stories", title: L("قصص المستخدم", "User stories"), body: L("كعميل، أريد رفع مستنداتي ومتابعة حالة طلبي. معيار القبول: يرى كل عميل طلباته فقط.", "As a customer, I want to upload my documents and track my request. Acceptance: each customer sees only their own requests.") },
  { id: "doc-visa-wb", app_id: "app-visa-portal", group: "what_built", title: L("ما تم بناؤه — رفع المستندات وصفحة الحالة", "What was built — Document upload and status page"), body: L("رفع المستندات، صفحة الحالة بالمراحل، وإخفاء الملاحظات الداخلية عن العملاء.", "Document upload, a staged status page, and internal notes hidden from customers.") },
  { id: "doc-visa-bp", app_id: "app-visa-portal", group: "best_practices", title: L("أفضل الممارسات", "Best practices used"), body: L("فحص «يرى كل عميل سجلاته فقط» قبل النشر.", "An own-records check runs before publish.") },
  // Rihlat Website
  { id: "doc-web-us", app_id: "app-rihlat-website", group: "user_stories", title: L("قصص المستخدم", "User stories"), body: L("كزائر، أريد رؤية أحدث العروض. معيار القبول: يظهر قسم العروض في الصفحة الرئيسية.", "As a visitor, I want to see the latest offers. Acceptance: the offers section shows on the home page.") },
  { id: "doc-web-wb", app_id: "app-rihlat-website", group: "what_built", title: L("ما تم بناؤه — قسم العروض الجديد", "What was built — New offers section"), body: L("قسم عروض قابل للتحرير على الصفحة الرئيسية.", "An editable offers section on the home page.") },
  { id: "doc-web-bp", app_id: "app-rihlat-website", group: "best_practices", title: L("أفضل الممارسات", "Best practices used"), body: L("محتوى يحرّره العميل بنفسه دون نشر تقني.", "Content the client edits themselves, no technical publish.") },
  // Trip Feedback
  { id: "doc-tf-us", app_id: "app-trip-feedback", group: "user_stories", title: L("قصص المستخدم", "User stories"), body: L("كعميل، أريد تقييم رحلتي من الجوال. معيار القبول: يعمل التقييم داخل تطبيق الجوال.", "As a customer, I want to rate my trip from mobile. Acceptance: feedback works inside the mobile app.") },
  { id: "doc-tf-wb", app_id: "app-trip-feedback", group: "what_built", title: L("ما تم بناؤه — النسخة الأولى", "What was built — First version"), body: L("شاشة تقييم بالنجوم وتعليق، توقفت عند الحد.", "A star-rating and comment screen; paused at the cap.") },
  { id: "doc-tf-bp", app_id: "app-trip-feedback", group: "best_practices", title: L("أفضل الممارسات", "Best practices used"), body: L("تشغيل داخل قشرة سِوار للجوال.", "Runs inside the Sewar mobile shell.") },
];

// ---------- Project documents (R5 §6) — one readable document per project ----------
export const project_docs: ProjectDoc[] = [
  {
    app_id: "app-supplier-contracts", coins_total: 720,
    releases: [
      { version: 4, roles: [{ role: L("موظف المشتريات", "Procurement officer"), can: L("حفظ مستندات العقد في تبويب خاص", "keep a contract's documents on their own tab"), where: L("صفحة العقد", "Contract page") }], data: [{ item: L("تبويب المستندات", "Documents tab"), status: L("مباشر", "Live") }] },
      { version: 1, roles: [
        { role: L("موظف المشتريات", "Procurement officer"), can: L("تسجيل عقود المورّدين والبحث فيها", "record and search supplier contracts"), where: L("قائمة العقود", "Contracts list") },
        { role: L("المالية", "Finance"), can: L("عرض العقود", "view contracts"), where: L("قائمة العقود", "Contracts list") },
      ], open: [{ item: L("اعتماد العقود الكبيرة", "Approval for large contracts"), when: L("نسخة لاحقة", "A later version") }] },
    ],
    about: {
      purpose: L("يتابع عقود المورّدين من المسودة إلى التجديد، ليرى قسم المشتريات كل التزام في مكان واحد.", "Tracks supplier contracts from draft to renewal, so procurement sees every commitment in one place."),
      users: [
        { role: L("المشتريات", "Procurement"), can: L("الإنشاء والتعديل", "create and edit") },
        { role: L("مدير المشتريات", "Procurement Manager"), can: L("الاعتماد", "approve") },
        { role: L("المالية", "Finance"), can: L("العرض", "view") },
      ],
      links: L("إدارة علاقات العملاء (المورّدون)", "CRM (suppliers)"), platforms: L("ويب", "Web"),
    },
    stories: [
      { id: "SC-01", feature: L("سجل العقود", "Contracts record"), points: 5, status: "built", version: 1,
        story: L("كموظف مشتريات، أريد تسجيل كل عقد مورّد بمورّده وقيمته وتواريخه، ليكون كل العقود في مكان واحد.", "As a procurement officer, I want to record each supplier contract with its supplier, value and dates, so that all contracts are in one place."),
        criteria: [L("قائمة فيها بحث وفلاتر حسب المورّد والحالة", "A list with search and filters by supplier and status"), L("نموذج بالمورّد والقيمة وتاريخ البداية والنهاية مطلوبة", "A form with the supplier, value, start date and end date required"), L("إمكانية إرفاق PDF الموقّع", "The signed PDF can be attached")] },
      { id: "SC-02", feature: L("الاعتماد", "Approval"), points: 8, status: "saved_not_live", version: 5,
        story: L("كمدير مشتريات، أريد أن تحتاج العقود فوق 50,000 ر.س إلى اعتمادي، لتُراجَع الالتزامات الكبيرة.", "As a procurement manager, I want contracts above SAR 50,000 to need my approval, so that large commitments are checked."),
        criteria: [L("مراحل: مسودة → بانتظار الاعتماد → ساري → منتهٍ", "Stages: Draft → Pending approval → Active → Expired"), L("مدير المشتريات وحده يعتمد", "Only the Procurement Manager can approve"), L("يُسجَّل الاعتماد بالاسم والتاريخ", "The approval is recorded with the name and date")] },
      { id: "SC-03", feature: L("التذكير", "Reminder"), points: 8, status: "planned",
        story: L("كمدير مشتريات، أريد تذكيرًا قبل انتهاء العقد بـ30 يومًا، لأجدّده أو أنهيه في الوقت المناسب.", "As a procurement manager, I want a reminder 30 days before a contract ends, so that I can renew it or end it in time."),
        criteria: [L("يُنبَّه المسؤول قبل 30 يومًا من تاريخ الانتهاء", "The owner is notified 30 days before the end date"), L("يظهر التذكير في مهامّي", "The reminder appears in My Work"), L("يرتبط بالعقد", "It links to the contract")] },
    ],
    history: [
      { date: "2026-10-05", asked: L("مكان لتتبّع عقود المورّدين", "A place to track supplier contracts"), built: [L("قائمة ونموذج عقود", "A Contracts list and form"), L("ربط المورّد بـCRM", "A supplier link to CRM"), L("إرفاق PDF", "A PDF attachment")], version: 1, coins: 420 },
      { date: "2026-10-31", asked: L("أظهِر مستندات العقد في تبويب خاص", "Show the contract documents on their own tab"), built: [L("تبويب المستندات على صفحة العقد", "A Documents tab on the contract page")], version: 4, published: true },
      { date: "2026-11-01", asked: L("اعتماد العقود الكبيرة", "Approval for large contracts"), built: [L("خط المراحل", "A stage line"), L("دور مدير المشتريات", "A Procurement Manager role"), L("قاعدة اعتماد فوق 50,000 ر.س", "An approval rule above SAR 50,000")], version: 5, coins: 300 },
    ],
    practices: [
      { name: L("دورة حياة عقود قياسية", "Standard contract lifecycle"), what: L("من مكتبة سَيْر", "from the Sayr library"), why: L("لتعمل التقارير والتذكيرات بنفس الطريقة", "so reports and reminders work the same way"), where: L("مراحل العقد", "The contract stages") },
      { name: L("صلاحيات حسب الدور", "Role-based permissions"), what: L("كل دور يرى ويفعل ما يحتاجه فقط", "each role sees and does only what it needs"), why: L("لحصر الاعتماد في دور واحد", "approval is limited to one role"), where: L("الأدوار والاعتماد", "Roles and approval") },
      { name: L("سجل تدقيق", "Audit trail"), what: L("كل تغيير يسجّل من ومتى", "every change records who made it and when"), why: L("للمساءلة", "for accountability"), where: L("كل سجل عقد", "Every contract record") },
      { name: L("توقيت أيام العمل", "Business-day timing"), what: L("التذكيرات تحسب أيام عمل الرياض", "reminders count Riyadh business days"), why: L("لمواعيد دقيقة", "for accurate timing"), where: L("التذكيرات وSLA", "Reminders and SLAs") },
    ],
  },
  {
    app_id: "app-visa-portal", coins_total: 520,
    about: { purpose: L("بوابة للعملاء لتقديم طلبات التأشيرة ومتابعة حالتها.", "A portal for customers to submit visa requests and track their status."),
      users: [{ role: L("العميل", "Customer"), can: L("التقديم والمتابعة", "submit and track") }, { role: L("موظف التأشيرات", "Visa officer"), can: L("المراجعة والطلب", "review and request") }],
      links: L("إدارة الخدمات", "Service Management"), platforms: L("ويب وجوال", "Web and mobile") },
    stories: [
      { id: "VP-01", feature: L("التقديم", "Submission"), points: 5, status: "saved_not_live", version: 3,
        story: L("كعميل، أريد تقديم طلب تأشيرة بكل مستنداتي، لأتابعه في مكان واحد.", "As a customer, I want to submit a visa request with all my documents, so that I can track it in one place."),
        criteria: [L("نموذج ببيانات مقدّم الطلب والبلد", "A form with applicant and country"), L("رفع المستندات المطلوبة", "Upload the required documents")] },
      { id: "VP-02", feature: L("الحالة", "Status"), points: 5, status: "saved_not_live", version: 3,
        story: L("كعميل، أريد رؤية مرحلة طلبي، لأعرف ما المتبقّي.", "As a customer, I want to see my request's stage, so that I know what's left."),
        criteria: [L("صفحة حالة بالمراحل", "A staged status page"), L("إخفاء الملاحظات الداخلية عن العملاء", "Internal notes hidden from customers")] },
      { id: "VP-03", feature: L("الخصوصية", "Privacy"), points: 3, status: "planned",
        story: L("كعميل، أريد ألا أرى إلا طلباتي، لتبقى بياناتي خاصة.", "As a customer, I want to see only my own requests, so that my data stays private."),
        criteria: [L("يرى كل عميل سجلاته فقط", "Each customer sees only their own records")] },
    ],
    history: [{ date: "2026-10-30", asked: L("رفع المستندات وصفحة الحالة", "Document upload and status page"), built: [L("رفع المستندات", "Document upload"), L("صفحة الحالة", "A status page")], version: 3, coins: 520 }],
    practices: [
      { name: L("فحص «سجلاتي فقط»", "Own-records check"), what: L("فحص عزل بيانات العملاء", "a customer data-isolation check"), why: L("لمنع رؤية بيانات غيرهم", "so no one sees another's data"), where: L("قبل كل نشر", "Before every publish") },
      { name: L("مراحل قياسية", "Standard stages"), what: L("دورة حياة من سَيْر", "a Sayr lifecycle"), why: L("لحالة واضحة", "for a clear status"), where: L("صفحة الحالة", "The status page") },
      { name: L("رفع آمن", "Secure upload"), what: L("مرفقات مقيّدة النوع", "type-restricted attachments"), why: L("للأمان", "for safety"), where: L("رفع المستندات", "Document upload") },
    ],
  },
  {
    app_id: "app-rihlat-website", coins_total: 90,
    releases: [
      { version: 6, roles: [
        { role: L("الزائر", "Visitor"), can: L("رؤية أحدث العروض على الصفحة الرئيسية", "see the latest offers on the home page"), where: L("الصفحة الرئيسية", "Home page") },
        { role: L("فريق التسويق", "Marketing"), can: L("تحرير العروض بنفسه", "edit the offers themselves"), where: L("إدارة المحتوى", "Content Management") },
      ] },
    ],
    about: { purpose: L("موقع رحلات العام للزوّار، يحرّره الفريق بنفسه.", "Rihlat's public website for visitors, edited by the team."),
      users: [{ role: L("الزائر", "Visitor"), can: L("التصفّح", "browse") }, { role: L("فريق التسويق", "Marketing"), can: L("تحرير المحتوى", "edit content") }],
      links: L("لا يوجد", "None"), platforms: L("ويب عام", "Public web") },
    stories: [
      { id: "WB-01", feature: L("الصفحة الرئيسية", "Home"), points: 3, status: "built", version: 6,
        story: L("كزائر، أريد رؤية هوية رحلات وعروضها، لأقرّر الحجز.", "As a visitor, I want to see Rihlat's identity and offers, so that I decide to book."),
        criteria: [L("واجهة بشعار وعنوان", "A hero with brand and tagline"), L("أقسام العروض والوجهات", "Offers and Destinations sections")] },
      { id: "WB-02", feature: L("العروض", "Offers"), points: 3, status: "built", version: 6,
        story: L("كزائر، أريد رؤية أحدث العروض، لأجد صفقة.", "As a visitor, I want to see the latest offers, so that I find a deal."),
        criteria: [L("قسم عروض بثلاثة عروض", "An offers section of three offers")] },
      { id: "WB-03", feature: L("تواصل", "Contact"), points: 2, status: "built", version: 6,
        story: L("كزائر، أريد وسيلة تواصل، لأستفسر.", "As a visitor, I want a way to get in touch, so that I can ask."),
        criteria: [L("قسم تواصل", "A Contact section")] },
    ],
    history: [{ date: "2026-10-29", asked: L("قسم العروض الجديد", "New offers section"), built: [L("قسم العروض في الرئيسية", "An offers section on the home page")], version: 6, coins: 90, published: true }],
    practices: [
      { name: L("تخطيط متجاوب", "Responsive layout"), what: L("يعمل على كل المقاسات", "works on every size"), why: L("لتجربة جوال جيدة", "for a good mobile experience"), where: L("كل الصفحات", "All pages") },
      { name: L("هوية العلامة", "Brand identity"), what: L("ألوان وخطوط رحلات", "Rihlat's colours and fonts"), why: L("للاتساق", "for consistency"), where: L("كامل الموقع", "The whole site") },
      { name: L("سرعة الصفحة", "Page speed"), what: L("صور مُحسّنة", "optimised images"), why: L("لتحميل أسرع", "for faster loads"), where: L("الصفحة الرئيسية", "The home page") },
    ],
  },
  {
    app_id: "app-trip-feedback", coins_total: 230,
    about: { purpose: L("تطبيق جوال ليقيّم العملاء رحلاتهم.", "A mobile app for customers to rate their trips."),
      users: [{ role: L("العميل", "Customer"), can: L("التقييم", "rate") }],
      links: L("لا يوجد", "None"), platforms: L("أندرويد وiOS", "Android and iOS") },
    stories: [
      { id: "TF-01", feature: L("التقييم", "Rating"), points: 4, status: "saved_not_live",
        story: L("كعميل، أريد تقييم رحلتي من الجوال، لأشارك رأيي.", "As a customer, I want to rate my trip from mobile, so that I share my view."),
        criteria: [L("شاشة تقييم بالنجوم", "A star-rating screen"), L("حقل تعليق", "A comment field")] },
      { id: "TF-02", feature: L("الإرسال", "Submit"), points: 3, status: "planned",
        story: L("كعميل، أريد إرسال تقييمي بسهولة، لأنتهي بسرعة.", "As a customer, I want to submit my feedback easily, so that I finish quickly."),
        criteria: [L("زر إرسال واضح", "A clear submit button")] },
      { id: "TF-03", feature: L("الإشعار", "Notify"), points: 3, status: "planned",
        story: L("كفريق، نريد إشعارًا بكل تقييم، لنتابعه.", "As a team, we want a notification for each rating, so that we follow up."),
        criteria: [L("إشعار عند وصول تقييم", "A notification on each new rating")] },
    ],
    history: [{ date: "2026-10-28", asked: L("النسخة الأولى", "First version"), built: [L("شاشة تقييم بالنجوم وتعليق", "A star-rating and comment screen")], version: 0, coins: 230 }],
    practices: [
      { name: L("قشرة الجوال", "Mobile shell"), what: L("يعمل داخل تطبيق سِوار", "runs inside the Sewar app"), why: L("لنشر أسرع", "for faster delivery"), where: L("التطبيق كاملًا", "The whole app") },
      { name: L("تصميم بسيط", "Simple design"), what: L("شاشة واحدة واضحة", "one clear screen"), why: L("لإكمال أعلى", "for higher completion"), where: L("شاشة التقييم", "The rating screen") },
      { name: L("وصولية", "Accessibility"), what: L("أهداف لمس كبيرة", "large touch targets"), why: L("لسهولة الاستخدام", "for ease of use"), where: L("كل الأزرار", "All buttons") },
    ],
  },
  {
    app_id: "app-supplier-payments", coins_total: 0,
    releases: [
      { version: 2, roles: [
        { role: L("المحاسب", "Accountant"), can: L("تسجيل مدفوعات المورّدين ومتابعة المستحقات", "record supplier payments and track what's due"), where: L("قائمة المدفوعات", "Payments list") },
        { role: L("المالية", "Finance"), can: L("رؤية المدفوعات المنقولة من النظام القديم", "see the payments moved from the old system"), where: L("قائمة المدفوعات", "Payments list") },
      ], data: [{ item: L("نقل بيانات المدفوعات", "Payments data transfer"), status: L("مكتمل", "Done") }] },
    ],
    about: { purpose: L("إعادة بناء نظام مدفوعات المورّدين القديم مع نقل بياناته.", "A rebuild of the old supplier-payments system with its data moved over."),
      users: [{ role: L("المالية", "Finance"), can: L("الإنشاء والاعتماد", "create and approve") }],
      links: L("عقود المورّدين", "Supplier Contracts"), platforms: L("ويب", "Web") },
    stories: [
      { id: "SP-01", feature: L("قائمة المدفوعات", "Payments list"), points: 5, status: "built", version: 2,
        blurb: L("سجّل مدفوعات المورّدين وشاهد المستحق.", "Record supplier payments and see what's due."),
        story: L("كمحاسب، أريد تسجيل مدفوعات المورّدين، لأتابع المستحقات.", "As an accountant, I want to record supplier payments, so that I track what's due."),
        criteria: [L("قائمة مدفوعات بفلتر المورّد", "A payments list with a supplier filter"), L("مراحل: مستحقة → معتمدة → مدفوعة", "Stages: Due → Approved → Paid")] },
      { id: "SP-02", feature: L("نقل المدفوعات القديمة", "Moving old payments"), points: 5, status: "built", version: 2,
        blurb: L("نُقلت مدفوعاتك القديمة، فاكتمل السجل.", "Your old payments were moved in, so the record is complete."),
        story: L("كمالية، أريد نقل المدفوعات القديمة، لأحتفظ بالسجل.", "As finance, I want the old payments moved over, so that I keep the record."),
        criteria: [L("مطابقة الحقول", "Field mapping"), L("تقرير نقل", "A transfer report")] },
      { id: "SP-03", feature: L("اعتماد الدفعات الكبيرة", "Approval of large payments"), points: 3, status: "planned",
        blurb: L("تنتظر المبالغ الكبيرة اعتماد مدير مالي.", "Large amounts wait for a finance manager."),
        story: L("كمدير مالي، أريد اعتماد الدفعات الكبيرة، للرقابة.", "As a finance manager, I want to approve large payments, for control."),
        criteria: [L("قاعدة اعتماد للمبالغ الكبيرة", "An approval rule for large amounts")] },
    ],
    history: [{ date: "2026-10-20", asked: L("إعادة بناء نظام المدفوعات", "Rebuild the payments system"), built: [L("قائمة المدفوعات", "A payments list"), L("نقل البيانات", "A data transfer")], version: 2, published: true }],
    practices: [
      { name: L("مطابقة السجلات", "Record reconciliation"), what: L("فحص تطابق العيّنة", "a sample-match check"), why: L("لسلامة النقل", "for a safe transfer"), where: L("نقل البيانات", "The data transfer") },
      { name: L("النظام القديم للقراءة فقط", "Old system read-only"), what: L("يُقفل بعد التحوّل", "locked after switch-over"), why: L("لمنع التعارض", "to avoid conflicts"), where: L("التحوّل", "Switch-over") },
      { name: L("سجل تدقيق", "Audit trail"), what: L("كل دفعة تسجّل من ومتى", "every payment records who and when"), why: L("للمساءلة", "for accountability"), where: L("كل دفعة", "Every payment") },
    ],
  },
];

// ---------- Project settings (R5 §7) ----------
const R = (name: Loc, v: boolean, c: boolean, e: boolean, a: boolean, d: boolean) => ({ name, view: v, create: c, edit: e, approve: a, delete: d });
export const project_settings: ProjectSettings[] = [
  {
    app_id: "app-supplier-contracts", who_uses: "employees",
    description: L("يتابع عقود المورّدين من المسودة إلى التجديد.", "Tracks supplier contracts from draft to renewal."),
    identity: { colors: ["#2563EB", "#0F172A", "#F97316"] },
    roles: [
      R(L("موظف المشتريات", "Procurement Officer"), true, true, true, false, false),
      R(L("مدير المشتريات", "Procurement Manager"), true, true, true, true, true),
      R(L("المالية", "Finance"), true, false, false, false, false),
    ],
    open_roles: ["procurement_officer", "procurement_manager", "finance", "system_manager"],
    languages: ["ar", "en"], default_language: "en",
    integrations: [{ key: "stripe", use: false }, { key: "mailchimp", use: false }],
  },
  {
    app_id: "app-visa-portal", who_uses: "customers",
    description: L("بوابة للعملاء لتقديم طلبات التأشيرة ومتابعة حالتها.", "A portal for customers to submit visa requests and track their status."),
    identity: { colors: ["#7C3AED", "#0F172A", "#06B6D4"] },
    domain: { default_address: "rihlat-portal.solvfast.com", placeholder: "portal.rihlat.sa", custom_domain: "", state: "none", cname: { type: "CNAME", name: "portal", value: "rihlat-portal.solvfast.com" } },
    roles: [
      R(L("العميل", "Customer"), true, true, false, false, false),
      R(L("موظف التأشيرات", "Visa Officer"), true, true, true, true, false),
    ],
    languages: ["ar", "en"], default_language: "en",
    integrations: [{ key: "stripe", use: true }, { key: "paymob", use: false }],
  },
  {
    app_id: "app-rihlat-website", who_uses: "customers",
    description: L("موقع رحلات العام للزوّار، يحرّره الفريق بنفسه.", "Rihlat's public website for visitors, edited by the team."),
    identity: { colors: ["#0EA5E9", "#0F172A", "#F59E0B"] },
    domain: { default_address: "rihlat-website.solvfast.com", placeholder: "www.rihlat.sa", custom_domain: "www.rihlat.sa", state: "waiting_dns", cname: { type: "CNAME", name: "www", value: "rihlat-website.solvfast.com" } },
    roles: [
      R(L("الزائر", "Visitor"), true, false, false, false, false),
      R(L("فريق التسويق", "Marketing"), true, true, true, false, false),
    ],
    languages: ["ar", "en"], default_language: "ar",
    integrations: [{ key: "mailchimp", use: true }],
  },
  {
    app_id: "app-trip-feedback", who_uses: "customers",
    description: L("تطبيق جوال ليقيّم العملاء رحلاتهم.", "A mobile app for customers to rate their trips."),
    identity: { colors: ["#DB2777", "#0F172A", "#14B8A6"] },
    roles: [R(L("العميل", "Customer"), true, true, false, false, false)],
    languages: ["ar", "en"], default_language: "en",
    integrations: [],
  },
  {
    app_id: "app-supplier-payments", who_uses: "employees",
    description: L("إعادة بناء نظام مدفوعات المورّدين القديم مع نقل بياناته.", "A rebuild of the old supplier-payments system with its data moved over."),
    identity: { colors: ["#059669", "#0F172A", "#6366F1"] },
    roles: [
      R(L("المحاسب", "Accountant"), true, true, true, false, false),
      R(L("المدير المالي", "Finance Manager"), true, true, true, true, true),
    ],
    open_roles: ["finance", "system_manager"],
    languages: ["ar", "en"], default_language: "en",
    integrations: [{ key: "zohobooks", use: false }],
  },
];

// ---------- Deliverables (Phase 9 §5.2) ----------
// Delivered projects → "ready"; not-yet-published → "ready_after_publish" (get_deliverables keeps this in sync).
const RDY = "ready", RAP = "ready_after_publish";
export const deliverables: Deliverable[] = [
  // Supplier Contracts (Business App, v4 delivered)
  { id: "dv-sc-1", app_id: "app-supplier-contracts", kind: "link", name: L("رابط التطبيق", "App link"), explanation: L("افتحه داخل نظامك.", "Open it inside your system."), value: "rihlat.solvfast.com/app/supplier-contracts", state: RDY },
  { id: "dv-sc-2", app_id: "app-supplier-contracts", kind: "text", name: L("من يمكنه استخدامه", "Who can use it"), explanation: L("الأدوار التي لها صلاحية.", "The roles with access."), value: "Procurement · Finance · System Manager", state: RDY },
  { id: "dv-sc-3", app_id: "app-supplier-contracts", kind: "file", name: L("دليل المستخدم", "User guide"), explanation: L("كيف يستخدم فريقك التطبيق.", "How your team uses the app."), file: { name: "Supplier Contracts — user guide.pdf", size: "860 KB" }, state: RDY },
  // Rihlat Website (Website, v6 delivered)
  { id: "dv-web-1", app_id: "app-rihlat-website", kind: "link", name: L("رابط الموقع", "Site link"), explanation: L("موقعك العام المباشر.", "Your public live site."), value: "rihlat.solvfast.com/site", state: RDY },
  { id: "dv-web-2", app_id: "app-rihlat-website", kind: "note", name: L("محرّر المحتوى", "Content editor"), explanation: L("حرّر المحتوى من إدارة المحتوى على نظامك.", "Edit content from Content Management on your system."), value: "Content Management · signed in as zeina@rihlat.sa", state: RDY },
  { id: "dv-web-3", app_id: "app-rihlat-website", kind: "text", name: L("نطاقك", "Your domain"), explanation: L("اربط نطاقك من موقعي · العناوين.", "Connect it from My Site · Addresses."), value: "www.rihlat.sa — not connected", state: RDY },
  { id: "dv-web-4", app_id: "app-rihlat-website", kind: "text", name: L("الصفحات", "Pages"), explanation: L("صفحات موقعك.", "Your site's pages."), value: "Home · Offers · Destinations · About · Contact", state: RDY },
  // Supplier Payments (Legacy App, v2 delivered)
  { id: "dv-sp-1", app_id: "app-supplier-payments", kind: "link", name: L("رابط التطبيق", "App link"), explanation: L("افتحه داخل نظامك.", "Open it inside your system."), value: "rihlat.solvfast.com/app/supplier-payments", state: RDY },
  { id: "dv-sp-2", app_id: "app-supplier-payments", kind: "file", name: L("تقرير نقل البيانات", "Data transfer report"), explanation: L("المورّدون 312 منقول/312 مطابق؛ المدفوعات 6,420 منقول/6,402 مطابق/18 للمراجعة.", "Suppliers 312 moved / 312 matched; Payments 6,420 moved / 6,402 matched / 18 need review."), file: { name: "Data transfer report.pdf", size: "1.4 MB" }, state: RDY },
  { id: "dv-sp-3", app_id: "app-supplier-payments", kind: "file", name: L("مطابقة الحقول", "Field mapping"), explanation: L("كيف قوبلت حقول النظام القديم.", "How the old system's fields were mapped."), file: { name: "Field mapping.pdf", size: "420 KB" }, state: RDY },
  { id: "dv-sp-4", app_id: "app-supplier-payments", kind: "text", name: L("التحوّل", "Switch-over"), explanation: L("أصبح النظام القديم للقراءة فقط.", "The old system became read-only."), value: "Read-only since 2026-10-21", state: RDY },
  // Visa Requests Portal (Client Web Portal, in review → ready after approve)
  { id: "dv-visa-1", app_id: "app-visa-portal", kind: "link", name: L("رابط البوابة", "Portal link"), explanation: L("بوابة عملائك.", "Your customers' portal."), value: "rihlat.solvfast.com/portal", state: RAP },
  { id: "dv-visa-2", app_id: "app-visa-portal", kind: "link", name: L("صفحة دخول العملاء", "Customer sign-in page"), explanation: L("حيث يسجّل عملاؤك الدخول.", "Where your customers sign in."), value: "rihlat.solvfast.com/portal/login", state: RAP },
  { id: "dv-visa-3", app_id: "app-visa-portal", kind: "text", name: L("كيف يحصل العملاء على حسابات", "How customers get accounts"), explanation: L("الإعداد الذي اخترته.", "The setting you chose."), value: "Customers sign up with their email and phone number", state: RAP },
  { id: "dv-visa-4", app_id: "app-visa-portal", kind: "credentials", name: L("حسابات عملاء تجريبية", "Test customer accounts"), explanation: L("جرّب البوابة بحساب عميل.", "Try the portal as a customer."), creds: [{ email: "saad.test@rihlat.sa", password: "Rh-Test-4821" }, { email: "lama.test@rihlat.sa", password: "Rh-Test-7390" }], state: RAP },
  { id: "dv-visa-5", app_id: "app-visa-portal", kind: "file", name: L("دليل العميل", "Customer guide"), explanation: L("كيف يستخدم عملاؤك البوابة.", "How your customers use the portal."), file: { name: "Visa portal — customer guide.pdf", size: "1.2 MB" }, state: RAP },
  { id: "dv-visa-6", app_id: "app-visa-portal", kind: "link", name: L("رابط لموقعك", "Link for your website"), explanation: L("أضفه إلى موقعك.", "Add it to your website."), value: "rihlat.solvfast.com/portal", link_label: L("تتبّع تأشيرتي", "Track my visa"), state: RAP },
  // Trip Feedback (Client Mobile App, never published)
  { id: "dv-tf-1", app_id: "app-trip-feedback", kind: "qr", name: L("تطبيق أندرويد", "Android app"), explanation: L("نزّله أو امسح رمز QR لتثبيته على هاتف.", "Download or scan the QR to install on a phone."), file: { name: "rihlat-trip-feedback-1.0.0.apk", size: "18.4 MB" }, value: "rihlat.solvfast.com/dl/rihlat-trip-feedback-1.0.0.apk", state: RAP },
  { id: "dv-tf-2", app_id: "app-trip-feedback", kind: "link", name: L("نسخة iOS التجريبية", "iOS test build"), explanation: L("رابط دعوة للتجربة على iOS.", "An invitation link to test on iOS."), value: "testflight.apple.com/join/rihlat-trip", state: RAP },
  { id: "dv-tf-3", app_id: "app-trip-feedback", kind: "credentials", name: L("دخول تجريبي", "Test login"), explanation: L("جرّب التطبيق بحساب.", "Try the app with an account."), creds: [{ email: "saad.test@rihlat.sa", password: "Rh-Test-4821" }], state: RAP },
  { id: "dv-tf-4", app_id: "app-trip-feedback", kind: "file", name: L("حزمة متجر", "Store listing pack"), explanation: L("أيقونة، أربع لقطات، ووصف بالعربية والإنجليزية.", "Icon, four screenshots, and a description in Arabic and English."), file: { name: "rihlat-trip-feedback-store-pack.zip", size: "6.2 MB" }, state: RAP },
  { id: "dv-tf-5", app_id: "app-trip-feedback", kind: "note", name: L("النشر للمتاجر", "Publishing to stores"), explanation: L("—", "—"), value: "Publishing to Google Play and the App Store is done by our team — Ask an expert.", state: RAP },
];

// ---------- Implementation steps (B1 — setting up the bought apps) ----------
type DoneGroup = "setup" | "apps" | "data" | "integrations" | "golive";
// A Done step stores each question → its answer (answer_text keeps real Arabic, B1 §4). what_we_setup mirrors the questions so the checklist ticks line up.
const done = (key: string, name: Loc, group: DoneGroup, set_up_on: string, qa: { q: Loc; a: Loc }[]): ImplementationStep => ({
  key, name, status: "done", group, set_up_on,
  what_we_setup: qa.map((x) => x.q),
  questions: qa.map((x, i) => ({ id: `q${i + 1}`, prompt: x.q, kind: "single" as const, answer: ["seeded"], answer_text: x.a })),
});
export const implSteps: ImplementationStep[] = [
  done("company", L("شركتك", "Your company"), "setup", "2026-09-08", [
    { q: L("اسم الشركة", "Company name"), a: L("شركة رحلات للسفر", "Rihlat Travel Co.") },
    { q: L("لون العلامة", "Brand colour"), a: L("بنفسجي (#7C3AED)", "Violet (#7C3AED)") },
    { q: L("الشعار", "Logo"), a: L("مرفوع", "Uploaded") },
  ]),
  done("structure", L("الهيكل والأدوار", "Structure and roles"), "setup", "2026-09-12", [
    { q: L("الإدارات", "Departments"), a: L("المبيعات، العمليات، خدمة العملاء، المالية", "Sales, Operations, Customer Service, Finance") },
    { q: L("الأدوار", "Roles"), a: L("مدير، موظّف، محاسب، مدير نظام", "Manager, Officer, Accountant, System Manager") },
    { q: L("الاعتمادات", "Approvals"), a: L("يعتمد المدير ما يزيد عن 50,000 ر.س", "A manager approves anything above SAR 50,000") },
  ]),
  done("crm", L("إدارة علاقات العملاء", "CRM"), "apps", "2026-09-15", [
    { q: L("مراحل الفرص", "Opportunity stages"), a: L("جديد ← تواصل ← عرض ← فوز/خسارة", "New → Contacted → Proposal → Won/Lost") },
    { q: L("من يملك العملاء المحتملين", "Who owns leads"), a: L("فريق المبيعات", "The Sales team") },
    { q: L("مصادر العملاء", "Lead sources"), a: L("الموقع، واتساب، التوصيات", "Website, WhatsApp, Referrals") },
  ]),
  done("ticket", L("إدارة التذاكر", "Ticket Management"), "apps", "2026-09-18", [
    { q: L("فرق الدعم", "Support teams"), a: L("خدمة العملاء، مكتب التأشيرات", "Customer Service, Visa Desk") },
    { q: L("الأولويات", "Priorities"), a: L("عاجلة، عالية، عادية، منخفضة", "Urgent, High, Normal, Low") },
    { q: L("أول رد", "First response"), a: L("خلال 4 ساعات عمل", "Within 4 business hours") },
  ]),
  done("content", L("إدارة المحتوى", "Content Management"), "apps", "2026-09-22", [
    { q: L("أنواع المحتوى", "Content types"), a: L("العروض، الأدلة، الأخبار", "Offers, Guides, News") },
    { q: L("من يعتمد", "Who approves"), a: L("ليلى حسن", "Layla Hassan") },
    { q: L("قنوات النشر", "Publishing channels"), a: L("الموقع، إنستغرام، البريد", "Website, Instagram, Email") },
  ]),
  {
    key: "service", name: L("إدارة الخدمات", "Service Management"), status: "your_turn", group: "apps",
    risk_items: ["roles_permissions"],
    what_we_setup: [
      L("أنواع الطلبات", "Request types"),
      L("المراحل التي يمر بها كل طلب", "The stages every request passes through"),
      L("من يتولّى كل نوع", "Who handles each type"),
      L("كم من الوقت يجب أن تُنجز كل مرحلة", "How fast each stage must be done"),
    ],
    questions: [
      { id: "q1", kind: "multiple", prompt: L("ما الخدمات التي يطلبها عملاؤك أكثر؟", "Which services do your customers ask for most?"), answer: ["visa", "hotel"], options: [
        { key: "visa", label: L("إصدار التأشيرات", "Visa processing") },
        { key: "hotel", label: L("حجز الفنادق", "Hotel booking") },
        { key: "flight", label: L("تغيير الرحلات", "Flight changes") },
        { key: "insurance", label: L("تأمين السفر", "Travel insurance") },
      ] },
      { id: "q2", kind: "proposal", prompt: L("المراحل المقترحة", "Proposed stages"), accepted: true, proposal: L("يتحرّك طلب التأشيرة: جديد ← فحص المستندات ← مُقدّم للسفارة ← القرار ← مغلق.", "A visa request moves: New → Documents check → Submitted to embassy → Decision → Closed.") },
      { id: "q3", kind: "single", prompt: L("من يتولّى طلبات التأشيرة؟", "Who handles visa requests?"), options: [
        { key: "ops", label: L("العمليات (سارة العتيبي)", "Operations (Sara Al-Otaibi)") },
        { key: "cs", label: L("خدمة العملاء (نورة الحربي)", "Customer Service (Nora Al-Harbi)") },
      ] },
      { id: "q4", kind: "single", prompt: L("كم يجب أن يستغرق فحص المستندات؟", "How fast should the documents check be done?"), options: [
        { key: "4h", label: L("4 ساعات عمل", "4 business hours") },
        { key: "1d", label: L("يوم عمل واحد", "1 business day") },
        { key: "2d", label: L("يوما عمل", "2 business days") },
      ] },
    ],
  },
  { key: "omnichannel", name: L("إدارة القنوات", "Omnichannel Management"), status: "not_started", group: "apps", what_we_setup: [L("قنوات التواصل", "Communication channels"), L("توجيه الرسائل", "Message routing")],
    questions: [
      { id: "q1", kind: "multiple", prompt: L("أي القنوات يجب أن تصل إلى فريقك؟", "Which channels should reach your team?"), options: [
        { key: "whatsapp", label: L("واتساب", "WhatsApp") }, { key: "email", label: L("البريد", "Email") },
        { key: "webchat", label: L("دردشة الموقع", "Website chat") }, { key: "instagram", label: L("إنستغرام", "Instagram") } ] },
      { id: "q2", kind: "proposal", prompt: L("توجيه الرسائل", "Message routing"), proposal: L("تذهب الرسائل إلى خدمة العملاء؛ وما لم يُجب خلال 15 دقيقة يُحوَّل إلى نورة الحربي.", "Messages go to Customer Service; unanswered after 15 minutes go to Nora Al-Harbi.") },
    ] },
  { key: "publish", name: L("إدارة النشر", "Publish Management"), status: "not_started", group: "apps", what_we_setup: [L("اعتماد المنشورات", "Post approval"), L("جدولة النشر", "Publishing schedule")],
    questions: [
      { id: "q1", kind: "single", prompt: L("من يعتمد المنشورات قبل نشرها؟", "Who approves posts before they go out?"), options: [
        { key: "huda", label: L("زينة محمد", "Zeina Mohamed") }, { key: "nora", label: L("نورة الحربي", "Nora Al-Harbi") } ] },
      { id: "q2", kind: "single", prompt: L("كم مرة تنشرون؟", "How often do you post?"), options: [
        { key: "daily", label: L("يوميًا", "Daily") }, { key: "thrice", label: L("ثلاث مرات أسبوعيًا", "Three times a week") }, { key: "weekly", label: L("أسبوعيًا", "Weekly") } ] },
    ] },
  { key: "quotation", name: L("إدارة عروض الأسعار", "Quotation Management"), status: "not_started", group: "apps", risk_items: ["roles_permissions"], what_we_setup: [L("من يعتمد عرض السعر", "Who approves a quotation"), L("مدة صلاحية العرض", "How long a quotation stays valid")],
    questions: [
      { id: "q1", kind: "single", prompt: L("من يعتمد عروض الأسعار فوق 20,000 ر.س؟", "Who approves quotations above SAR 20,000?"), options: [
        { key: "fahad", label: L("فهد القحطاني", "Fahad Al-Qahtani") }, { key: "huda", label: L("زينة محمد", "Zeina Mohamed") } ] },
      { id: "q2", kind: "single", prompt: L("كم مدة صلاحية عرض السعر؟", "How long is a quotation valid?"), options: [
        { key: "7", label: L("7 أيام", "7 days") }, { key: "14", label: L("14 يومًا", "14 days") }, { key: "30", label: L("30 يومًا", "30 days") } ] },
    ] },
  { key: "legacy", name: L("البيانات السابقة", "Legacy data"), status: "not_started", group: "data", kind: "legacy_data", what_we_setup: [L("مصادر البيانات", "Data sources"), L("مطابقة الحقول", "Field mapping"), L("نقل تجريبي", "A test transfer")] },
  { key: "integrations", name: L("التكاملات", "Integrations"), status: "with_team", group: "integrations", kind: "integrations", phase: "configuration",
    what_we_setup: [L("الأنظمة التي ستُربط", "Systems to connect"), L("من يستلم التنبيهات", "Who receives alerts")],
    questions: [
      { id: "q1", kind: "single", prompt: L("الأنظمة التي ستُربط", "Systems to connect"), answer: ["seeded"], answer_text: L("سترايب (المدفوعات)، ميلتشيمب (البريد)", "Stripe (payments), Mailchimp (email)") },
      { id: "q2", kind: "single", prompt: L("من يستلم تنبيهات التكامل", "Who receives integration alerts"), answer: ["seeded"], answer_text: L("أحمد الراشد", "Ahmad Al-Rashid") },
    ] },
  { key: "users", name: L("المستخدمون", "Users"), status: "not_started", group: "golive", kind: "users", depends_on: ["structure"], what_we_setup: [L("إضافة المستخدمين", "Add users")] },
  { key: "golive", name: L("الإطلاق", "Go live"), status: "not_started", group: "golive", kind: "go_live", depends_on: ["company", "structure", "crm", "ticket", "content", "service", "omnichannel", "publish", "quotation", "legacy", "integrations", "users"], what_we_setup: [L("مراجعة كل ما جُهّز", "Review everything set up")] },
];

// ---------- Implementation items (S2 §2.4) — one list; phases per type; status computed. 5 of 13 done. ----------
export const implItems: ImplItem[] = [
  { id: "ii-company", name: L("شركتك", "Your company"), type: "setup", icon: "Building2", phases: ["done", "done", "done"] },
  { id: "ii-structure", name: L("الهيكل والأدوار", "Structure and roles"), type: "setup", icon: "Network", phases: ["done", "done", "done"] },
  { id: "ii-crm", name: L("إدارة علاقات العملاء", "CRM"), type: "app", logo_key: "crm", phases: ["done", "done", "done", "done", "done"] },
  { id: "ii-ticket", name: L("إدارة التذاكر", "Ticket Management"), type: "app", logo_key: "ticket-management", phases: ["done", "done", "done", "done", "done"] },
  { id: "ii-content", name: L("إدارة المحتوى", "Content Management"), type: "app", logo_key: "content-management", phases: ["done", "done", "done", "done", "done"] },
  { id: "ii-service", name: L("إدارة الخدمات", "Service Management"), type: "app", logo_key: "service-management", phases: ["ip", "ns", "ns", "ns", "ns"] },
  { id: "ii-omni", name: L("إدارة القنوات", "Omnichannel Management"), type: "app", logo_key: "omnichannel", phases: ["ns", "ns", "ns", "ns", "ns"] },
  { id: "ii-publish", name: L("إدارة النشر", "Publish Management"), type: "app", logo_key: "publish-management", phases: ["done", "ip", "ns", "ns", "ns"] },
  { id: "ii-quotation", name: L("إدارة عروض الأسعار", "Quotation Management"), type: "app", logo_key: "quotation", phases: ["ns", "ns", "ns", "ns", "ns"] },
  { id: "ii-legacy", name: L("البيانات السابقة", "Legacy data"), type: "legacy", icon: "Database", phases: ["ip", "ns", "ns", "ns"] },
  { id: "ii-stripe", name: L("Stripe", "Stripe"), type: "integration", mark_id: "dl-stripe", phases: ["done", "done", "done", "done"] },
  { id: "ii-twilio", name: L("Twilio", "Twilio"), type: "integration", mark_id: "dl-twilio", phases: ["done", "ip", "ns", "ns"] },
  { id: "ii-mailchimp", name: L("Mailchimp", "Mailchimp"), type: "integration", mark_id: "dl-mailchimp", phases: ["done", "done", "done", "done"] },
  { id: "ii-users", name: L("المستخدمون", "Users"), type: "setup", icon: "Users", phases: ["ns", "ns", "ns"] },
  { id: "ii-golive", name: L("الإطلاق", "Go live"), type: "golive", icon: "Rocket", phases: ["ns", "ns"] },
];

// ---------- Agent transactions (R6 §4) — three hires on 2026-09-01; amounts = each agent's monthly plan price ----------
export const transactions: Transaction[] = [
  { id: "tx-1", date: "2026-09-01", type: "hire", agent_id: "agent-customer-service", agent: L("موظّف خدمة العملاء", "Customer Service Officer"), credits: 875, amount: 281.25 },
  { id: "tx-2", date: "2026-09-01", type: "hire", agent_id: "agent-sales", agent: L("مستشار المبيعات", "Sales Consultant"), credits: 750, amount: 234.38 },
  { id: "tx-3", date: "2026-09-01", type: "hire", agent_id: "agent-operations", agent: L("مراقب العمليات", "Operations Monitor"), credits: 1500, amount: 468.75 },
];

// ---------- Agent logs (R6 §7) — six per hired agent, each a short conversation; credits are part of "used" ----------
const PL = (o: unknown) => JSON.stringify(o, null, 2);
// §4.4 — every agent's one Failed entry states the same reason in its AI response.
const FAIL_REASON = L("لم يُعثر على رقم الحجز REQ-9921.", "The booking number REQ-9921 wasn't found.");
// A structured output table (refs 18/19) — shown in the expanded row and inline in the conversation.
const TRAVELLERS: AgentOutputTable = {
  title: L("قائمة المسافرين النشطين", "Active Travellers List"), rows_label: L("5 صفوف", "5 rows"),
  columns: [L("المسافر", "Traveller"), L("الحالة", "Status"), L("الحساب", "Account"), L("منذ", "Since")],
  rows: [["Al-Faisaliah Group", "Active", "Corporate", "Jan 2025"], ["Aramco Travel Desk", "Active", "Corporate", "Mar 2025"], ["NEOM Mobility", "Active", "Corporate", "Nov 2024"], ["Almarai Corporate Travel", "Active", "Corporate", "Feb 2026"], ["Rotana Hotels", "Active", "Supplier", "Jun 2025"]],
};
const LEAD_SCORES: AgentOutputTable = {
  title: L("درجات العملاء المحتملين", "Lead Scores"), rows_label: L("4 صفوف", "4 rows"),
  columns: [L("الشركة", "Company"), L("الحجم", "Size"), L("الدرجة", "Score"), L("التوجيه", "Routed")],
  rows: [["Najd Schools", "40", "86", "Sales"], ["Aramco Teams", "80", "91", "Sales"], ["Elite Weddings", "60", "88", "Sales"], ["Gulf Bank", "25", "72", "Sales"]],
};
export const agent_logs: AgentLog[] = [
  // Customer Service Officer — visa-status & booking replies to customers
  ...[
    { u: "Nora Al-Harbi", who: "Saad", country: "France", ask: "When will my France visa be ready?", reply: "Hi Saad — your France visa is in review and typically takes 5–7 business days. We'll message you the moment it's approved.", cr: 12 },
    { u: "Nora Al-Harbi", who: "Lama", country: "Italy", ask: "Can I change my hotel in Rome?", reply: "Of course, Lama. I've flagged your Rome booking for a change and a travel advisor will confirm options within the hour.", cr: 10 },
    { u: "Nora Al-Harbi", who: "Omar", country: "Turkey", ask: "Is breakfast included in my Istanbul package?", reply: "Yes, Omar — your Istanbul package includes daily breakfast at the hotel.", cr: 8 },
    { u: "Nora Al-Harbi", who: "Zeina", country: "Maldives", ask: "I need to cancel one night.", reply: "I've noted your Maldives cancellation request for one night; a human advisor will process the refund per the policy.", cr: 14 },
    { u: "Nora Al-Harbi", who: "Faisal", country: "UAE", ask: "Do you offer airport pickup in Dubai?", reply: "Yes — airport pickup in Dubai can be added. Shall I request it for your arrival?", cr: 9 },
    { u: "Nora Al-Harbi", who: "Sara", country: "Egypt", ask: "My flight time changed.", reply: "Thanks for letting us know, Sara. I've logged the Cairo flight change and alerted your advisor to re-check the transfers.", cr: 11 },
  ].map((x, i) => {
    const failed = i === 5; const h = Math.round(x.cr / 2);
    return {
      id: `lg-cr-${i + 1}`, agent_id: "agent-customer-service", user: x.u, request: L(x.ask, x.ask), action: L("صاغ ردًا على مسافر", "Drafted a reply to a traveller"),
      credits: x.cr, status: (failed ? "failed" : "success") as "success" | "failed", channel: "whatsapp" as const,
      time: `2026-11-0${(i % 2) + 1} ${String(9 + i).padStart(2, "0")}:15`,
      ...(failed ? { fail_reason: FAIL_REASON } : {}),
      ...(!failed && i === 0 ? { output_table: TRAVELLERS } : {}),
      response: failed ? FAIL_REASON : L(x.reply, x.reply),
      output: failed ? L("لا مخرج — مُرِّر لإنسان", "No output — handed to a human") : L(`رد مقترح لـ${x.who}`, `Draft reply to ${x.who}`),
      turns: [
        { role: "user" as const, text: L(x.ask, x.ask) },
        { role: "agent" as const, text: failed ? L(`مرحبًا ${x.who}، أحتاج رقم حجزك للتحقق.`, `Hi ${x.who}, I need your booking number to check.`) : L(x.reply, x.reply), credits: h, payload: PL({ customer: x.who, channel: "whatsapp", country: x.country, action: failed ? "request_booking_no" : "draft_reply", confidence: failed ? 0.41 : 0.94 }), ...(!failed && i === 0 ? { output_table: TRAVELLERS } : {}) },
        { role: "user" as const, text: failed ? L("لا أذكر رقم الحجز.", "I don't remember the booking number.") : L("شكرًا لك!", "Thanks!") },
        { role: "agent" as const, text: failed ? L("لم أجد الحجز بالاسم. سيتابع أحد المستشارين معك.", "I couldn't find the booking by name. A human advisor will follow up with you.") : L(`سعدت بخدمتك يا ${x.who}.`, `Glad to help, ${x.who}.`), credits: x.cr - h, payload: PL({ customer: x.who, lookup: failed ? "not_found" : "ok", escalated: failed }) },
      ],
    };
  }),
  // Sales Consultant — qualifying group-trip leads
  ...[
    { u: "Fahad Al-Qahtani", co: "Najd Schools", size: 40, score: 86, cr: 16 },
    { u: "Fahad Al-Qahtani", co: "Gulf Bank", size: 25, score: 72, cr: 14 },
    { u: "Fahad Al-Qahtani", co: "Taif Tours", size: 12, score: 48, cr: 10 },
    { u: "Fahad Al-Qahtani", co: "Aramco Teams", size: 80, score: 91, cr: 18 },
    { u: "Fahad Al-Qahtani", co: "Red Sea Co", size: 18, score: 63, cr: 12 },
    { u: "Fahad Al-Qahtani", co: "Elite Weddings", size: 60, score: 88, cr: 15 },
  ].map((x, i) => {
    const failed = i === 5; const h = Math.round(x.cr / 2);
    return {
      id: `lg-lq-${i + 1}`, agent_id: "agent-sales", user: x.u, request: L(`سجّل عميل: ${x.co}`, `Score lead: ${x.co}`), action: L("أهّل عميلًا محتملًا", "Qualified a lead"),
      credits: x.cr, status: (failed ? "failed" : "success") as "success" | "failed", channel: "ticket" as const,
      time: `2026-11-0${(i % 2) + 1} ${String(10 + i).padStart(2, "0")}:05`,
      ...(failed ? { fail_reason: FAIL_REASON } : {}),
      ...(!failed && i === 0 ? { output_table: LEAD_SCORES } : {}),
      response: failed ? FAIL_REASON : L(`الدرجة ${x.score}/100 — ${x.score >= 70 ? "وُجّه للمبيعات" : "متابعة لاحقة"}`, `Score ${x.score}/100 — ${x.score >= 70 ? "routed to sales" : "nurture"}`),
      output: failed ? L("لا درجة", "No score") : L(`درجة العميل ${x.co}`, `Lead score for ${x.co}`),
      turns: [
        { role: "user" as const, text: L(`عميل مجموعة جديد: ${x.co}، ${x.size} شخصًا.`, `New group lead: ${x.co}, ${x.size} people.`) },
        { role: "agent" as const, text: failed ? L("أحتاج الميزانية والوجهة لحساب الجاهزية.", "I need the budget and destination to score readiness.") : L(`أراجع حجم المجموعة وسجلّ الشركة.`, `Checking the group size and the company's history.`), credits: h, payload: PL({ company: x.co, group_size: x.size, missing: failed ? ["budget", "destination"] : [] }) },
        { role: "user" as const, text: failed ? L("لا تتوفّر هذه التفاصيل بعد.", "Those details aren't available yet.") : L("ما الدرجة؟", "What's the score?") },
        { role: "agent" as const, text: failed ? L("لا يمكن حساب درجة موثوقة الآن. تُركت للمتابعة اليدوية.", "I can't produce a reliable score yet. Left for manual follow-up.") : L(`درجة الجاهزية ${x.score}/100 — ${x.score >= 70 ? "وُجّه للمبيعات" : "متابعة"}.`, `Readiness score ${x.score}/100 — ${x.score >= 70 ? "routed to sales" : "nurture"}.`), credits: x.cr - h, payload: PL({ company: x.co, score: failed ? null : x.score, routed: failed ? "manual" : x.score >= 70 ? "sales" : "nurture" }), ...(!failed && i === 0 ? { output_table: LEAD_SCORES } : {}) },
      ],
    };
  }),
  // Operations Monitor — assigning tickets and warning before SLA breaches (U5 §4.4)
  ...[
    { u: "Nora Al-Harbi", t: "TK-4821 · Refund not received", team: "Finance", cr: 30 },
    { u: "Nora Al-Harbi", t: "TK-4830 · Change a booking", team: "Customer Service", cr: 28 },
    { u: "Sara Al-Otaibi", t: "TK-4836 · Visa documents missing", team: "Visa Desk", cr: 34 },
    { u: "Nora Al-Harbi", t: "TK-4844 · Baggage complaint", team: "Customer Service", cr: 26 },
    { u: "Sara Al-Otaibi", t: "TK-4851 · Insurance claim", team: "Finance", cr: 32 },
    { u: "Nora Al-Harbi", t: "TK-4860 · Group booking issue", team: "Sales", cr: 29 },
  ].map((x, i) => {
    const failed = i === 5; const h = Math.round(x.cr / 2);
    return {
      id: `lg-kw-${i + 1}`, agent_id: "agent-operations", user: x.u, request: L(`أسنِد التذكرة ${x.t}`, `Assign ticket ${x.t}`), action: failed ? L("حذّر قبل تجاوز SLA", "Warned before an SLA breach") : L("أسند تذكرة", "Assigned a ticket"),
      credits: x.cr, status: (failed ? "failed" : "success") as "success" | "failed", channel: "ticket" as const,
      time: `2026-11-0${(i % 2) + 1} ${String(11 + i).padStart(2, "0")}:40`,
      ...(failed ? { fail_reason: FAIL_REASON } : {}),
      response: failed ? FAIL_REASON : L(`أُسندت ${x.t} إلى فريق ${x.team} وضُبط موعد الاستحقاق.`, `Assigned ${x.t} to the ${x.team} team and set its due time.`),
      output: failed ? L("لا مخرج — بانتظار بيانات", "No output — waiting on data") : L(`إسناد: ${x.t}`, `Assignment: ${x.t}`),
      turns: [
        { role: "user" as const, text: L(`أسنِد التذكرة ${x.t}.`, `Assign ticket ${x.t}.`) },
        { role: "agent" as const, text: failed ? L(`أتحقّق من التذكرة ${x.t}.`, `Checking ticket ${x.t}.`) : L(`أراجع نوع التذكرة ${x.t} وحمل الفرق.`, `Reviewing ${x.t}'s type and the teams' load.`), credits: h, payload: PL({ ticket: x.t, team: failed ? null : x.team, load_ok: !failed }) },
        { role: "user" as const, text: failed ? L("ما الوضع؟", "What's the status?") : L("جيد، تابِع المهلة.", "Good, watch the deadline.") },
        { role: "agent" as const, text: failed ? L("تعذّر إسناد التذكرة: رقم الحجز المرتبط غير موجود، وستتجاوز SLA خلال ساعة. صعّدتُها لمراجعة بشرية.", "Couldn't assign the ticket — the linked booking number wasn't found, and it will breach SLA within an hour. I escalated it for a human to review.") : L(`أسندتُها إلى ${x.team} عند 60% من المهلة، وسأحذّر عند 80%.`, `Assigned to ${x.team} at 60% of the deadline; I'll warn at 80%.`), credits: x.cr - h, payload: PL({ ticket: x.t, assigned_to: failed ? null : x.team, sla_pct: failed ? 92 : 60, escalated: failed }) },
      ],
    };
  }),
];

// ---------- Senaiy Copilot (U4b) — ONE Copilot across every app in the plan; nothing bought in the seed ----------
const STD_DESC = L("للأسئلة اليومية عن بياناتك.", "For everyday questions about your data.");
const PRM_DESC = L("استخدام شهري أكبر، لمن يعتمد على سِنائي طوال اليوم.", "More monthly use, for people who rely on Senaiy all day.");
export const copilots: Copilot[] = [
  { id: "cp-senaiy", package_key: "workspace", works_in: L("عبر كل تطبيقاتك", "Across your apps"),
    levels: [{ key: "standard", price: 67.50, credits: 300, desc: STD_DESC }, { key: "premium", price: 101.25, credits: 450, desc: PRM_DESC }],
    // O15 §5 — Copilot purchased: Premium, 8 seats, 6 assigned (matches the Billing ▸ Plan seed).
    bought: { standard: 0, premium: 8 }, cycle_allowance: 3600, used: 1180, overtime: 0,
    seats: [
      { user: "Zeina Mohamed", level: "premium" }, { user: "Nora Al-Harbi", level: "premium" },
      { user: "Fahad Al-Qahtani", level: "premium" }, { user: "Sara Al-Otaibi", level: "premium" },
      { user: "Ahmad Al-Rashid", level: "premium" }, { user: "Layla Hassan", level: "premium" },
    ] },
];

// ---------- System (client side, §9.4) ----------
export const systemApps: SystemApp[] = [
  { id: "app-crm", name: L("إدارة علاقات العملاء", "CRM"), folder: "servefast", modules: [L("العملاء", "Customers"), L("الفرص", "Opportunities")] },
  { id: "app-ticket-management", name: L("إدارة التذاكر", "Ticket Management"), folder: "servefast", modules: [L("التذاكر", "Tickets")] },
  { id: "app-service-management", name: L("إدارة الخدمات", "Service Management"), folder: "servefast", modules: [L("الطلبات", "Requests")] },
  { id: "app-omnichannel", name: L("إدارة القنوات", "Omnichannel Management"), folder: "servefast", modules: [L("المحادثات", "Conversations")] },
  { id: "app-content", name: L("إدارة المحتوى", "Content Management"), folder: "sada", modules: [L("المقالات", "Articles")] },
  { id: "app-publish", name: L("إدارة النشر", "Publish Management"), folder: "sada", modules: [L("النشر", "Publishing")] },
  { id: "app-visa-portal", name: L("بوابة طلبات التأشيرات", "Visa Requests Portal"), modules: [L("الطلبات", "Requests")] },
  { id: "app-rihlat-website", name: L("موقع رحلات", "Rihlat Website"), modules: [L("الصفحات", "Pages")] },
  { id: "app-supplier-contracts", name: L("عقود المورّدين", "Supplier Contracts"), modules: [L("العقود", "Contracts")] },
  { id: "app-knowledge-hub", name: L("مركز المعرفة", "Knowledge Hub"), modules: [L("المقالات", "Articles"), L("التصنيفات", "Categories")] },
  // ----- Workspace grid apps (Client SaaS launcher layout) -----
  { id: "app-servefast", name: L("ServeFast", "ServeFast"), logo_key: "servefast", modules: [L("إدارة علاقات العملاء", "CRM"), L("إدارة التذاكر", "Ticket Management"), L("إدارة الخدمات", "Service Management"), L("إدارة القنوات", "Omnichannel Management")] },
  { id: "app-sada", name: L("صدى", "Sada"), logo_key: "sada", modules: [L("إدارة المحتوى", "Content Management"), L("إدارة النشر", "Publish Management")] },
  { id: "app-rasd", name: L("رَصد", "Rasd"), modules: [L("التقارير", "Reports"), L("لوحات المعلومات", "Dashboards")] },
  { id: "app-saqr", name: L("سَقر للتخطيط الاستراتيجي", "Saqr Strategic Suite"), logo_key: "saqr", modules: [L("التخطيط", "Planning"), L("مؤشرات الأداء", "KPIs")] },
  { id: "app-sayr", name: L("إطار سَيْر", "Sayr Framework"), logo_key: "sayr", modules: [L("الإعداد", "Setup"), L("المراحل", "Stages")] },
  { id: "app-senaiy", name: L("نظام سيناي للوكلاء", "Senaiy Agentic System"), logo_key: "senaiy", modules: [L("وكلاء الذكاء الاصطناعي", "AI Agents"), L("السجلات", "Logs"), L("رصيد الذكاء الاصطناعي", "AI Credits"), L("العمل النشط", "Active Work")] },
  { id: "app-senaiypedia", name: L("سينايبيديا", "SenaiyPedia"), modules: [L("المعرفة", "Knowledge")] },
  { id: "app-org", name: L("الهيكل التنظيمي", "Organization Structure"), modules: [L("الأقسام", "Departments"), L("الأدوار", "Roles")] },
  { id: "app-experience", name: L("مركز التجربة", "Experience Center"), modules: [L("التجارب", "Experiences")] },
  { id: "app-settings", name: L("الإعدادات", "Settings"), modules: [L("عام", "General")] },
];
export const launcher: Launcher = {
  greeting: L("مساء الخير، زينة", "Good afternoon, Zeina"),
  greeting_sub: L("رحلات · الثلاثاء 3 نوفمبر", "Rihlat Travel · Tuesday, November 3"),
  catalog: L("دليل · استكشف دليل النظام", "Daleel · Explore the system catalog"),
  my_work: { title: L("مهامي", "My Work"), subtitle: L("مهامك عبر كل التطبيقات", "Your tasks across every app"), due_today: 6, at_risk: 22 },
  // The flat workspace grid, in the Client SaaS order. "__sewar__" = Sewar App Builder → My Projects.
  grid: ["app-servefast", "app-sada", "app-rasd", "app-saqr", "__sewar__", "__impl__", "app-sayr", "app-senaiy", "app-senaiypedia", "app-org", "app-experience", "app-settings"],
  folders: [
    { key: "servefast", name: L("ServeFast", "ServeFast"), app_ids: ["app-crm", "app-ticket-management", "app-service-management", "app-omnichannel"] },
    { key: "sada", name: L("صدى", "Sada"), app_ids: ["app-content", "app-publish"] },
    { key: "sewar", name: L("سِوار", "Sewar"), app_ids: ["app-rihlat-website", "app-supplier-contracts", "app-supplier-payments"] },
  ],
  standalone: ["app-knowledge-hub"],
};
