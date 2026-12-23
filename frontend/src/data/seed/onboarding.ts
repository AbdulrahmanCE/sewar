import type { OBSection, OBApp, OBQuestion, OBOption, OBAnswer, Loc } from "@/data/types";

const L = (ar: string, en: string): Loc => ({ ar, en });
const O = (key: string, ar: string, en: string): OBOption => ({ key, label: L(ar, en) });
type QExtra = Partial<Pick<OBQuestion, "help" | "options" | "proposal" | "optional" | "readonly_text" | "placeholder">>;
const Q = (id: string, labAr: string, labEn: string, pAr: string, pEn: string, kind: OBQuestion["kind"], extra: QExtra = {}): OBQuestion =>
  ({ id, label: L(labAr, labEn), prompt: L(pAr, pEn), kind, ...extra });

/** The onboarding question tree for Rihlat's plan (B3 §3). Ordered: company → structure → ServeFast
 *  (its apps + add-on) → Sada → integrations → data → team → review. Editable here, not in the screens. */
export const onboarding: OBSection[] = [
  { key: "company", label: L("شركتك", "Your company"), apps: [
    { key: "company", label: L("شركتك", "Your company"), impl_key: "company", questions: [
      Q("logo", "الشعار", "Logo", "شعار شركتك", "Your logo", "logo", { help: L("يظهر أعلى مساحة عملك.", "Shown at the top of your workspace."), optional: true }),
      Q("name", "اسم مساحة العمل", "Workspace name", "اسم مساحة عملك", "Your workspace name", "text", { placeholder: L("رحلات للسفر", "Rihlat Travel") }),
      Q("known", "من اشتراكك", "From your subscription", "ما نعرفه من اشتراكك", "What we know from your subscription", "readonly", { readonly_text: L("السعودية · السفر والسياحة · 12 مستخدمًا · الفئة 2", "Saudi Arabia · Travel & Tourism · 12 users · Tier 2") }),
    ] },
  ] },
  { key: "structure", label: L("هيكلك", "Your structure"), apps: [
    { key: "structure", label: L("الهيكل والأدوار", "Structure and roles"), impl_key: "structure", questions: [
      Q("deps", "الإدارات", "Departments", "ما إداراتك؟", "What are your departments?", "chips", { help: L("أضف أو احذف حسب فرقك.", "Add or remove to match your teams.") }),
      Q("roles", "الأدوار", "Roles you use", "ما الأدوار التي تستخدمها؟", "Which roles do you use?", "chips"),
      Q("approver", "من يعتمد الاستثناءات", "Who approves exceptions", "من يعتمد الاستثناءات؟", "Who approves exceptions?", "person"),
    ] },
  ] },
  { key: "servefast", label: L("ServeFast", "ServeFast"), apps: [
    { key: "omnichannel", label: L("إدارة القنوات", "Omnichannel Management"), logo_key: "omnichannel", impl_key: "omnichannel", questions: [
      Q("channels", "القنوات", "Channels", "ما القنوات التي يستخدمها عملاؤك؟", "Which channels do your customers use?", "multiple", { help: L("سنجمعها في صندوق وارد واحد.", "We'll bring them into one inbox."), options: [O("whatsapp", "واتساب", "WhatsApp"), O("instagram", "إنستغرام", "Instagram"), O("email", "البريد", "Email"), O("webchat", "دردشة الموقع", "Website chat"), O("phone", "الهاتف", "Phone")] }),
      Q("hours", "ساعات العمل", "Working hours", "ما ساعات عملك؟", "Your working hours", "single", { options: [O("sun_thu", "الأحد–الخميس 09:00–18:00", "Sun–Thu 09:00–18:00"), O("everyday", "كل يوم", "Every day"), O("24", "على مدار الساعة", "Around the clock"), O("other", "أخرى", "Other")] }),
      Q("first", "من يجيب أولًا", "Who answers first", "من يجيب على الرسائل الجديدة أولًا؟", "Who answers new messages first?", "person", { help: L("فريق أو شخص.", "A team or a person.") }),
    ] },
    { key: "ticket", label: L("إدارة التذاكر", "Ticket Management"), logo_key: "ticket-management", impl_key: "ticket", questions: [
      Q("types", "أنواع التذاكر", "Ticket types", "ما أنواع التذاكر التي تحتاجها؟", "Which ticket types do you need?", "multiple", { options: [O("complaint", "شكوى", "Complaint"), O("change", "تغيير حجز", "Booking change"), O("refund", "استرجاع", "Refund"), O("visa", "مشكلة تأشيرة", "Visa issue")] }),
      Q("receive", "من يستلم", "Who receives", "من يستلم التذاكر الجديدة؟", "Who receives new tickets?", "single", { options: [O("turn", "بالتناوب", "Shared in turn"), O("sup", "يُسندها مشرف", "A supervisor assigns"), O("type", "حسب النوع", "By type")] }),
    ] },
    { key: "crm", label: L("إدارة علاقات العملاء", "CRM"), logo_key: "crm", impl_key: "crm", questions: [
      Q("sources", "مصادر العملاء", "Lead sources", "من أين يأتي عملاؤك المحتملون؟", "Where do your leads come from?", "multiple", { options: [O("web", "الموقع", "Website"), O("wa", "واتساب", "WhatsApp"), O("ref", "توصية", "Referral"), O("corp", "شركات", "Corporate")] }),
      Q("stages", "مراحل الصفقة", "Deal stages", "مراحل صفقاتك", "Your deal stages", "proposal", { proposal: L("جديد ← مؤهّل ← عرض مُرسل ← فوز/خسارة.", "New → Qualified → Quote sent → Won / Lost.") }),
      Q("owner", "من يملك حسابات الشركات", "Who owns corporate accounts", "من يملك حسابات الشركات؟", "Who owns corporate accounts?", "person"),
    ] },
    { key: "service", label: L("إدارة الخدمات", "Service Management"), logo_key: "service-management", impl_key: "service", questions: [
      Q("services", "الخدمات", "Services", "ما الخدمات التي يطلبها عملاؤك أكثر؟", "Which services do customers ask for most?", "multiple", { options: [O("visa", "إصدار التأشيرات", "Visa processing"), O("hotel", "حجز الفنادق", "Hotel booking"), O("flight", "الرحلات", "Flights"), O("group", "رحلات المجموعات", "Group trips")] }),
      Q("stages", "المراحل", "Stages", "المراحل لكل خدمة", "The stages for each service", "proposal", { proposal: L("جديد ← فحص المستندات ← مُقدّم للسفارة ← القرار ← مغلق.", "New → Documents check → Submitted → Decision → Closed.") }),
      Q("handles", "من يتولّى الخدمات", "Who handles services", "من يتولّى طلبات التأشيرة؟", "Who handles visa requests?", "single", { help: L("سيستلم كل طلب تأشيرة جديد.", "They'll receive every new visa request."), options: [O("ops", "العمليات · سارة العتيبي", "Operations · Sara Al-Otaibi"), O("cs", "خدمة العملاء · نورة الحربي", "Customer Service · Nora Al-Harbi")] }),
      Q("sla", "سرعة فحص المستندات", "Documents-check speed", "كم يجب أن يستغرق فحص المستندات؟", "How fast must the documents check be done?", "single", { options: [O("same", "نفس اليوم", "Same day"), O("1d", "يوم عمل واحد", "1 working day"), O("2d", "يوما عمل", "2 working days")] }),
    ] },
    { key: "quotation", label: L("إدارة عروض الأسعار", "Quotation Management"), logo_key: "quotation", addon: true, impl_key: "quotation", questions: [
      Q("approver", "من يعتمد العروض الكبيرة", "Who approves large quotes", "من يعتمد عروض الأسعار فوق 20,000 ر.س؟", "Who approves quotations above SAR 20,000?", "person"),
      Q("valid", "مدة صلاحية العرض", "Quote validity", "كم مدة صلاحية عرض السعر؟", "How long is a quotation valid?", "single", { options: [O("7", "7 أيام", "7 days"), O("14", "14 يومًا", "14 days"), O("30", "30 يومًا", "30 days")] }),
      Q("lang", "لغة العرض", "Quote language", "لغة عرض السعر", "Quotation language", "single", { options: [O("ar", "العربية", "Arabic"), O("en", "الإنجليزية", "English"), O("both", "كلاهما", "Both")] }),
    ] },
  ] },
  { key: "sada", label: L("صدى", "Sada"), apps: [
    { key: "content", label: L("إدارة المحتوى", "Content Management"), logo_key: "content-management", impl_key: "content", questions: [
      Q("where", "أين تنشر", "Where you publish", "أين تنشر؟", "Where do you publish?", "multiple", { options: [O("ig", "إنستغرام", "Instagram"), O("x", "إكس", "X"), O("li", "لينكدإن", "LinkedIn"), O("tt", "تيك توك", "TikTok")] }),
      Q("voice", "نبرة العلامة", "Brand voice", "ما نبرة علامتك؟", "Your brand's voice", "single", { options: [O("formal", "رسمية", "Formal"), O("friendly", "ودّية", "Friendly"), O("playful", "مرحة", "Playful")] }),
    ] },
    { key: "publish", label: L("إدارة النشر", "Publish Management"), logo_key: "publish-management", impl_key: "publish", questions: [
      Q("approver", "من يعتمد المنشورات", "Who approves posts", "من يعتمد المنشورات قبل نشرها؟", "Who approves posts before they go out?", "person"),
      Q("days", "أيام النشر", "Posting days", "في أي أيام تنشرون عادة؟", "On which days do you usually post?", "days"),
    ] },
  ] },
  { key: "integrations", label: L("التكاملات", "Integrations"), apps: [
    { key: "int-stripe", label: L("Stripe", "Stripe"), impl_key: "integrations", questions: [
      Q("connect", "ربط Stripe", "Connect Stripe", "Stripe — بأي التطبيقات يجب أن يتصل؟", "Stripe — which apps should it connect to?", "multiple", { options: [O("quotation", "إدارة عروض الأسعار", "Quotation Management"), O("service", "إدارة الخدمات", "Service Management"), O("crm", "إدارة علاقات العملاء", "CRM")] }),
      Q("account", "حساب Stripe", "Stripe account", "هل لديك حساب Stripe؟", "Do you already have a Stripe account?", "single", { options: [O("yes", "نعم", "Yes"), O("no", "لا، ساعدني في إنشائه", "No, help me create one")] }),
    ] },
    { key: "int-twilio", label: L("Twilio", "Twilio"), impl_key: "integrations", questions: [
      Q("connect", "ربط Twilio", "Connect Twilio", "Twilio — بأي التطبيقات يجب أن يتصل؟", "Twilio — which apps should it connect to?", "multiple", { options: [O("omnichannel", "إدارة القنوات", "Omnichannel Management"), O("ticket", "إدارة التذاكر", "Ticket Management")] }),
      Q("account", "حساب Twilio", "Twilio account", "هل لديك حساب Twilio؟", "Do you already have a Twilio account?", "single", { options: [O("yes", "نعم", "Yes"), O("no", "لا، ساعدني في إنشائه", "No, help me create one")] }),
    ] },
    { key: "int-mailchimp", label: L("Mailchimp", "Mailchimp"), impl_key: "integrations", questions: [
      Q("connect", "ربط Mailchimp", "Connect Mailchimp", "Mailchimp — بأي التطبيقات يجب أن يتصل؟", "Mailchimp — which apps should it connect to?", "multiple", { options: [O("content", "إدارة المحتوى", "Content Management"), O("crm", "إدارة علاقات العملاء", "CRM")] }),
      Q("account", "حساب Mailchimp", "Mailchimp account", "هل لديك حساب Mailchimp؟", "Do you already have a Mailchimp account?", "single", { options: [O("yes", "نعم", "Yes"), O("no", "لا، ساعدني في إنشائه", "No, help me create one")] }),
    ] },
  ] },
  { key: "data", label: L("بياناتك", "Your data"), apps: [
    { key: "data", label: L("بياناتك", "Your data"), impl_key: "legacy", questions: [
      Q("where", "أين عملاؤك اليوم", "Where customers are today", "أين عملاؤك اليوم؟", "Where are your customers today?", "single", { options: [O("sheet", "إكسل أو Google Sheets", "Excel or Google Sheets"), O("system", "نظام آخر", "Another system"), O("none", "لا مكان بعد", "Nowhere yet")] }),
      Q("file", "ملف البيانات", "Data file", "ارفع ملفًا", "Upload a file", "file", { optional: true }),
      Q("move", "ما ننقله", "What to move", "ما الذي يجب أن ننقله؟", "What should we move?", "multiple", { options: [O("customers", "العملاء", "Customers"), O("open", "الطلبات المفتوحة", "Open requests"), O("past", "الحجوزات السابقة", "Past bookings")] }),
    ] },
  ] },
  { key: "team", label: L("فريقك", "Your team"), apps: [
    { key: "team", label: L("فريقك", "Your team"), impl_key: "users", questions: [
      Q("how", "كيف نضيف فريقك", "How to add your team", "كيف نضيف مستخدميك الـ12؟", "How should we add your 12 users?", "single", { options: [O("upload", "رفع قائمة", "Upload a list"), O("invite", "سأدعوهم بالبريد", "Invite them by email myself"), O("team", "فريقنا يضيفهم", "Our team adds them")] }),
    ] },
  ] },
  { key: "review", label: L("المراجعة", "Review"), apps: [{ key: "review", label: L("المراجعة", "Review"), impl_key: "golive", questions: [] }] },
];

/** Seed answers (B3 §3.8): company, structure, CRM, Ticket, Content answered; Service 2 of 4. */
export const obAnswers: Record<string, OBAnswer> = {
  "company.name": { value: [], text: "Rihlat Travel" },
  "company.known": { value: ["ack"] },
  "structure.deps": { value: ["Sales", "Customer Service", "Operations", "Finance", "Visa Desk"] },
  "structure.roles": { value: ["Agent", "Supervisor", "Sales Executive", "Manager"] },
  "structure.approver": { value: [], text: "Fahad Al-Qahtani" },
  "ticket.types": { value: ["complaint", "change", "refund", "visa"] },
  "ticket.receive": { value: ["type"] },
  "crm.sources": { value: ["web", "wa", "corp"] },
  "crm.stages": { value: ["accepted"] },
  "crm.owner": { value: [], text: "Fahad Al-Qahtani" },
  "content.where": { value: ["ig", "x", "li"] },
  "content.voice": { value: ["friendly"] },
  "service.services": { value: ["visa", "hotel"] },
  "service.stages": { value: ["accepted"] },
};
