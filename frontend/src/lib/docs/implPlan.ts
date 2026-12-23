import type { DocModel, DocBlock } from "@/lib/docs/model";

/** "Your implementation plan" (U1 §3.4) — SolvFast's plan filled with Rihlat's answers. Internal codes
 * (J-01, ST-01, BR-01) live in the downloaded file only; the on-screen view drops them. */
export function implPlanModel(isAr: boolean, date: string): DocModel {
  const P = (ar: string, en: string) => (isAr ? ar : en);
  const blocks: DocBlock[] = [
    { type: "heading", level: 1, num: "1", text: P("ما سنُعِدّه", "What we'll set up") },
    { type: "para", text: P("رقمنة عمليات خدمة عملاء رحلات في نظام واحد: CRM، التذاكر، الخدمات، القنوات، المحتوى والنشر.", "Digitise Rihlat's customer-service operations in one system: CRM, Tickets, Service, Omnichannel, Content and Publish.") },
    { type: "bullets", items: [
      P("CRM · العملاء والفرص ومتابعتها", "CRM · Customers and opportunities, tracked"),
      P("إدارة التذاكر · الدعم وسياسات SLA", "Ticket Management · support and SLA policies"),
      P("إدارة الخدمات · أنواع الطلبات ومراحلها", "Service Management · request types and their stages"),
      P("إدارة القنوات · واتساب والبريد في مكان واحد", "Omnichannel · WhatsApp and email in one place"),
    ] },
    { type: "heading", level: 1, num: "2", text: P("من يستخدمه", "Who uses it") },
    { type: "table", header: [P("الدور", "Role"), P("ما يمكنه فعله", "What they can do")], rows: [
      ["Customer Service", P("إنشاء وتعديل الطلبات", "Create & edit requests")],
      ["Sales Manager", P("اعتماد الفرص الكبيرة", "Approve major opportunities")],
      ["Finance", P("عرض فقط", "View only")],
    ] },
    { type: "heading", level: 1, num: "3", text: P("كيف تتدفّق طلباتك", "How your requests flow") },
    { type: "bullets", items: [
      P("J-01 · طلب خدمة: مُقدّم ← فحص ← إسناد ← حل ← مغلق", "J-01 · Service request: Submitted → Check → Assign → Resolve → Closed"),
      P("ST-01 · التأشيرة: جديد ← المستندات ← السفارة ← القرار ← مغلق", "ST-01 · Visa: New → Documents → Embassy → Decision → Closed"),
    ] },
    { type: "heading", level: 1, num: "4", text: P("التكاملات", "Connections") },
    { type: "table", header: [P("التكامل", "Connection"), P("لماذا", "What it's for")], rows: [
      ["Stripe", P("المدفوعات", "Payments")], ["Twilio", P("رسائل واتساب", "WhatsApp messages")], ["Mailchimp", P("البريد التسويقي", "Email")],
    ] },
    { type: "heading", level: 1, num: "5", text: P("البيانات التي سننقلها", "Data we'll move") },
    { type: "para", text: P("من أدواتك القديمة: العملاء، التذاكر المحلولة السابقة، والعقود.", "From your old tools: customers, past resolved tickets, and contracts.") },
    { type: "heading", level: 1, num: "6", text: P("قواعدك", "Your rules") },
    { type: "bullets", items: [
      P("BR-01 · طلبات التأشيرة فوق 10,000 ر.س تحتاج اعتماد المدير", "BR-01 · Visa requests over SAR 10,000 need a manager's approval"),
      P("BR-02 · تذكير قبل انتهاء العقد بـ30 يومًا", "BR-02 · Reminder 30 days before a contract ends"),
    ] },
    { type: "heading", level: 1, num: "7", text: P("أسئلة مفتوحة", "Open questions") },
    { type: "bullets", items: [P("هل تُنقل التذاكر الأقدم من سنتين؟", "Migrate tickets older than two years?")] },
  ];
  return { fileBase: "Rihlat_Implementation_Plan_v1", title: P("خطة تنفيذك", "Your implementation plan"), client: "Rihlat Travel", version: "v1", date, blocks };
}

/** The same sections for the on-screen view, with the internal codes (J-01 / ST-01 / BR-01) stripped. */
export function implPlanScreenBlocks(isAr: boolean): DocBlock[] {
  const strip = (s: string) => s.replace(/^[A-Z]{1,3}-\d+\s·\s/, "");
  return implPlanModel(isAr, "").blocks.map((b) => b.type === "bullets" ? { ...b, items: b.items.map(strip) } : b);
}
