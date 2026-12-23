/**
 * Data + derivation for the "Your system" live preview panel (O9). Pure (no React), so the "≤7 words" rule and
 * the percentages are checkable in node. The panel reads only the onboarding state already in the session.
 */
import type { Loc, StartFlow } from "@/data/types";

const L = (ar: string, en: string): Loc => ({ ar, en });

import type { SenaiyPose } from "@/lib/senaiy";
export type Pose = SenaiyPose;
export interface Line { pose: Pose; ar: string; en: string }

// Senaiy's one-liners (O9 §3). Tokens: {name} {industry} {city} {currency} {users} {count} {agent} {app}.
export const SENAIY_LINES: Record<string, Line> = {
  opens:       { pose: "wave",         en: "Hi, I'm Senaiy! Let's build your system.", ar: "أهلًا، أنا سيناي! لنبنِ نظامك." },
  name:        { pose: "thumbs_up",    en: "Love it! Building **{name}** now.",         ar: "جميل! أبني نظام **{name}** الآن." },
  industry:    { pose: "pointing",     en: "**{industry}**? I know just what you need.", ar: "**{industry}**؟ أعرف ما تحتاجه." },
  city:        { pose: "wave",         en: "**{city}**! Prices in **{currency}**.",      ar: "**{city}**! الأسعار بـ**{currency}**." },
  users:       { pose: "arms_crossed", en: "**{users}** seats, ready!",                  ar: "**{users}** مقعدًا، جاهزة!" },
  solution:    { pose: "pointing",     en: "Your apps for **{industry}**. See how each helps.", ar: "تطبيقاتك لـ**{industry}**. اكتشف كيف تساعدك." },
  agents_step: { pose: "thinking",     en: "Want AI teammates?",                         ar: "تريد زملاء أذكياء؟" },
  agent_added: { pose: "thumbs_up",    en: "**{agent}** joined **{app}**!",              ar: "**{agent}** انضم إلى **{app}**!" },
  agents_no:   { pose: "wave",         en: "No problem. Add them anytime.",              ar: "لا بأس، أضفهم متى شئت." },
  account:     { pose: "shield",       en: "Sign in to save it all.",                   ar: "سجّل الدخول لنحفظ كل شيء." },
  signed_in:   { pose: "thumbs_up",    en: "Done! Let's see your offer.",               ar: "تم! لنرَ عرضك." },
  not_offered: { pose: "thinking",     en: "Not yet, but we're on it.",                 ar: "ليس بعد، لكننا نعمل عليه." },
};

/** True only when every {token} the line references has a non-empty value — so Senaiy never speaks a line with a
 * dangling variable (e.g. "? I know just what you need" when the industry isn't known yet). O12 §1. */
export function lineReady(key: string, ctx: Record<string, string>): boolean {
  const line = SENAIY_LINES[key];
  if (!line) return false;
  const tokens = line.en.match(/\{(\w+)\}/g) ?? [];
  return tokens.every((tok) => (ctx[tok.slice(1, -1)] ?? "").trim().length > 0);
}

export function fillLine(key: string, lang: "ar" | "en", ctx: Record<string, string>): string {
  const line = SENAIY_LINES[key] ?? SENAIY_LINES.opens;
  const name20 = (ctx.name ?? "").length > 20 ? (ctx.name ?? "").slice(0, 20) + "…" : (ctx.name ?? "");
  const c = { ...ctx, name: name20 };
  return (lang === "ar" ? line.ar : line.en).replace(/\{(\w+)\}/g, (_, k) => c[k] ?? "");
}

// Rank of each Senaiy milestone, so the bubble never "speaks" when something is cleared (O11 §1.2).
export const RANK: Record<string, number> = { opens: 0, name: 1, industry: 2, city: 3, users: 4, solution: 5, agents_step: 6, agents_no: 6, agent_added: 6, account: 7, signed_in: 8 };

/** The resting milestone for the current state. `qid` is the active Q1 sub-screen, so Back shows the right line. */
export function restingKey(flow: StartFlow, activeStep: number, qid: string): string {
  const a = flow.answers;
  if (flow.verified) return "signed_in";
  if (activeStep === 4) return "account";
  if (a.want_agents === "no") return "agents_no";
  if (activeStep === 3) return "agents_step";
  if (activeStep === 2) return "solution";
  // step 1 — tie the answer line to the screen being shown, not just to what's filled
  if (a.users != null && qid === "users") return "users";
  if (a.city && qid === "location") return "city";
  if (a.industry) return "industry";
  if (a.company_name) return "name";
  return "opens";
}

// ── Progress (O9 §2.1 / O11 §1.2) — the % follows the CURRENT values, up and down ──
export function pctFor(flow: StartFlow, activeStep: number, addedCount: number): number {
  const a = flow.answers; let p = 0;
  if (a.company_name) p = 10;
  if (a.industry) p = 25;
  if (a.country && a.city) p = 40;
  if (a.users != null) p = 55;
  if (activeStep >= 2) p = Math.max(p, 75);
  if (activeStep >= 3) p = Math.max(p, 85);
  if (addedCount > 0) p = Math.max(p, 90);
  if (flow.verified) p = 100;
  // going back lowers the step → p drops to what's currently filled (never above the step cap)
  if (activeStep < 2) p = Math.min(p, 55);
  if (activeStep < 3) p = Math.min(p, 75);
  if (activeStep < 4 && !flow.verified) p = Math.min(p, 90);
  return p;
}
// O11 §1.1 — the hint is the current task (the first empty required field), not "Next".
export function taskFor(flow: StartFlow, activeStep: number): { text: Loc; spark: boolean } {
  const a = flow.answers;
  const task = (t: Loc, spark = false) => ({ text: t, spark });
  if (flow.verified) return task(L("نظامك جاهز", "Your system is ready"), true);
  if (activeStep === 4) return task(L("سجّل الدخول لرؤية عرضك", "Sign in to see your offer"));
  if (activeStep === 3) return task(L("اختر زملاءك الأذكياء", "Choose your AI teammates"));
  if (activeStep === 2) return task(L("انظر كيف تساعدك تطبيقاتك", "See how your apps help"));
  if (!a.company_name) return task(L("سمِّ نظامك", "Name your system"));
  if (!a.industry) return task(L("اختر قطاعك", "Pick your industry"));
  if (!a.country || !a.city) return task(L("أخبرنا أين تعمل", "Tell us where you work"));
  if (a.users == null) return task(L("حدّد حجم فريقك", "Set your team size"));
  return task(L("نظامك جاهز", "Your system is ready"), true);
}

// ── Sample items in "In your system" (O9 §4), per industry key. Dot: sky, then flame. ──
export const SAMPLE_ITEMS: Record<string, [Loc, Loc]> = {
  travel:        [L("طلب تأشيرة · روان أ.", "Visa request · Rawan A."), L("عرض رحلة جماعية · 14 مسافرًا", "Group trip quote · 14 travellers")],
  healthcare:    [L("موعد · د. سامي، 10:30", "Appointment · Dr. Sami, 10:30"), L("ملف مريض · مُحدَّث", "Patient file · updated")],
  realestate:    [L("وحدة B-204 · حُجزت معاينة", "Unit B-204 · viewing booked"), L("تجديد عقد · خلال 30 يومًا", "Lease renewal · due in 30 days")],
  hotels:        [L("حجز · 3 ليالٍ، غرفة 412", "Booking · 3 nights, Room 412"), L("طلب نزيل · مغادرة متأخرة", "Guest request · late checkout")],
  professional:  [L("طلب استشارة · إقرار ضريبي", "Consultation request · Tax filing"), L("خطاب تكليف · للتوقيع", "Engagement letter · to sign")],
  retail:        [L("طلب #4821 · خرج للتوصيل", "Order #4821 · out for delivery"), L("طلب إرجاع · تبديل مقاس", "Return request · size swap")],
  gov:           [L("معاملة · تجديد رخصة", "Transaction · licence renewal"), L("طلب مواطن · بانتظار مستند", "Citizen request · awaiting a document")],
  transport:     [L("شحنة #SA-7731 · قيد النقل", "Shipment #SA-7731 · in transit"), L("طلب تسعيرة · 2 طن، جدة", "Rate request · 2 tons, Jeddah")],
  education:     [L("تسجيل طالب · الفصل الثاني", "Student enrolment · Term 2"), L("طلب شهادة · جاهز", "Certificate request · ready")],
  legal:         [L("قضية · جلسة الأحد", "Case · hearing on Sunday"), L("عقد · بانتظار المراجعة", "Contract · pending review")],
  events:        [L("فعالية · معرض الرياض", "Event · Riyadh Expo"), L("طلب رعاية · الفئة الذهبية", "Sponsorship request · Gold tier")],
  construction:  [L("مشروع · فيلا A، مرحلة 2", "Project · Villa A, phase 2"), L("أمر تغيير · بانتظار الاعتماد", "Change order · awaiting approval")],
  hajj:          [L("مجموعة حجّاج · 40 معتمرًا", "Pilgrim group · 40 for Umrah"), L("طلب تأشيرة · بانتظار نفاذ", "Visa request · awaiting Nafath")],
};

// Arabic-speaking markets → show the "EN · ع" chip.
export const AR_COUNTRIES = new Set(["SA", "AE", "EG", "BH", "OM", "QA", "KW", "JO", "IQ", "SY", "LB", "YE", "LY", "TN", "DZ", "MA", "SD", "MR", "PS"]);

/** The company monogram — first letters of the first two words, uppercased (no-op for Arabic). One word → one. */
export function monogram(name?: string): string {
  if (!name) return "";
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}
