import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import {
  Button, Card, CardContent, Input, Checkbox, Label,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
  Tooltip, TooltipTrigger, TooltipContent, TooltipProvider,
} from "@solvfast/ui";
import { Check, ChevronRight, ChevronLeft, Sun, Moon, Globe, Download, Loader2, Eye, EyeOff, Search, Mail, X, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as sapi from "@/services/startApi";
import { loc, fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { Stepper } from "@/components/purchase/Stepper";
import { useCardForm } from "@/components/purchase/CardForm";
import { isDeclined, applePayAllowed, isAppleBrowser, BRANDS, type Brand } from "@/lib/onboarding/payments";
import { Icon, SearchSelect, NumberField } from "@/components/onboarding/parts";
import SenaiyBox from "@/components/onboarding/SenaiyBox";
import { SystemPreview, SystemStrip } from "@/components/onboarding/SystemPreview";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import { celebrate } from "@/lib/onboarding/confetti";
import { appLogo } from "@/lib/logos";
import { makePdf } from "@/lib/onboarding/pdf";
import solvfastLogo from "@/assets/solvfast-logo.png";
import { SENAIY } from "@/lib/senaiy";
const senaiySuccess = SENAIY.thumbs_up_half; // Account created — head rises above the card, cut by its bottom edge
const senaiyWelcome = SENAIY.wave;           // Welcome to SolvFast — full body on the glow floor
import { INDUSTRIES, industryByKey, industryShort, tierForUsers, SIZE_CHIPS, CHAT_PLACEHOLDER } from "@/lib/onboarding/config";
import { allCountries, countryByCode, citiesOf, toCurrency } from "@/lib/onboarding/geo";
import type { StartFlow as Flow, StartFlowAnswers, Loc } from "@/data/types";

const STEP_KEYS = ["st6_step1", "st6_step2", "st6_step3", "st6_step4", "st6_step5", "st6_step6"];

// Money in the offer's currency (label follows the country; magnitudes stay as computed).
const CUR_SYM: Record<string, { ar: string; en: string }> = { SAR: { ar: "ر.س", en: "SAR" }, AED: { ar: "د.إ", en: "AED" }, EGP: { ar: "ج.م", en: "EGP" }, BHD: { ar: "د.ب", en: "BHD" }, OMR: { ar: "ر.ع", en: "OMR" }, QAR: { ar: "ر.ق", en: "QAR" }, KWD: { ar: "د.ك", en: "KWD" }, JOD: { ar: "د.أ", en: "JOD" }, USD: { ar: "$", en: "USD" } };
// Every amount: converted from SAR to the country's currency (O11 §7.1), then currency · space · grouping · 2 decimals.
function money(nSar: number, lang: "ar" | "en", code: string): string {
  const sym = CUR_SYM[code] ?? { ar: code, en: code };
  const num = new Intl.NumberFormat(lang === "ar" ? "ar-SA" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(toCurrency(nSar, code));
  return lang === "ar" ? `${num} ${sym.ar}` : `${sym.en} ${num}`;
}
const upper = (s?: string) => (s ? s.toUpperCase() : undefined);
/** Render **bold** spans in a localized string. */
function MdLine({ text }: { text: string }) {
  return <>{text.split(/\*\*/).map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <span key={i}>{p}</span>))}</>;
}

function Flag({ code, className = "" }: { code?: string; className?: string }) {
  if (!code) return null;
  return <span className={`fi fi-${code.toLowerCase()} ${className}`} style={{ width: "1.33em", height: "1em", backgroundSize: "cover", borderRadius: 2 }} />;
}
export function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-[18px] w-[18px]" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function StartFlow() {
  const { t, language, direction, theme, toggleLanguage, toggleTheme } = useApp();
  const navigate = useNavigate();
  const isWelcome = useLocation().pathname.endsWith("/welcome");
  const d = useApi(["get_start_flow"], sapi.get_start_flow).data;
  const [leaveOpen, setLeaveOpen] = useState(false);
  if (!d) return null;

  const activeStep = isWelcome ? 5 : currentStep(d);
  const reached = reachedStep(d);
  const wide = activeStep === 5;
  // After payment, every step shows ✓ (current beyond the last). O7 §7.
  const stepperCurrent = d.paid ? 6 : activeStep - 1;
  // Which sub-screen the live panel reflects (O9) — the active Q1–Q3 question, or the account step.
  const panelScreen = activeStep <= 3 ? currentQ(d).id : "account";
  const onStepClick = (i: number) => {
    const n = i + 1;
    if (n <= 3) { const first = pipelineFor(d.answers).find((q) => q.step === n); if (first) sapi.start_revisit(first.id); }
    else if (n === 4 && d.verified) sapi.start_goto(5); // already signed in → the account form is done; jump to the offer
    else sapi.start_goto(n);
    if (isWelcome) navigate("/start"); // leave the welcome screen so the jumped-to step is shown
  };

  return (
    <div dir={direction} className="sf-app font-alexandria flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border sf-glass">
        <div className={`mx-auto flex h-14 items-center gap-4 px-4 ${wide ? "max-w-[1200px]" : "max-w-6xl"}`}>
          <button onClick={() => setLeaveOpen(true)} aria-label="SolvFast" className="flex shrink-0 items-center gap-2"><img src={solvfastLogo} alt="" className="h-9 w-9 object-contain" /><span className="hidden text-base font-extrabold tracking-tight sm:inline">SolvFast</span></button>
          <div className="ms-auto flex shrink-0 items-center gap-1">
            <Button variant="text" size="sm" onClick={toggleLanguage}><Globe className="h-4 w-4" /> {language === "ar" ? "EN" : "ع"}</Button>
            <Button variant="ghost" size="icon-sm" className="!rounded-lg" aria-label="theme" onClick={toggleTheme}>{theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button>
          </div>
        </div>
      </header>
      <div className="sticky top-14 z-30 translate-y-2">
        <div className={`mx-auto px-4 py-1.5 ${wide ? "max-w-[1200px]" : "max-w-6xl"}`}>
          <div className="hidden min-[1100px]:block"><Stepper steps={STEP_KEYS.map((k) => ({ key: k, label: t(k) }))} current={stepperCurrent} reached={Math.max(reached - 1, stepperCurrent)} onStepClick={onStepClick} /></div>
          <div className="text-sm font-semibold min-[1100px]:hidden">{fill(t("st4_step_of"), { n: activeStep, name: t(STEP_KEYS[activeStep - 1]) })}</div>
          <div className="mt-2 flex gap-1 min-[1100px]:hidden">{STEP_KEYS.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < stepperCurrent ? "bg-primary" : i === stepperCurrent ? "bg-primary/40" : "bg-muted"}`} />)}</div>
        </div>
      </div>

      <main className="flex flex-1 flex-col">
        {isWelcome ? <Welcome flow={d} navigate={navigate} />
          : activeStep <= 4 ? (
            <>
              {/* <1200px: a slim strip pinned under the stepper (O9 §5) */}
              <div className="sticky top-[104px] z-20 px-4 pt-2 min-[1200px]:hidden"><SystemStrip flow={d} activeStep={activeStep} reached={reached} screen={panelScreen} /></div>
              {/* ≥1200px: the question column + the live "Your system" panel (O9 §1) */}
              <div className="mx-auto grid w-full max-w-[1240px] flex-1 grid-cols-1 gap-7 px-4 pb-2 pt-4 min-[1200px]:grid-cols-[56%_44%]">
                <div className={`flex min-w-0 flex-col ${activeStep <= 3 ? "min-[1200px]:h-[calc(100dvh-136px)] min-[1200px]:max-h-[680px]" : ""}`}>{activeStep <= 3 ? <QuestionFlow flow={d} /> : <AccountStep flow={d} navigate={navigate} />}</div>
                <aside className="hidden min-[1200px]:block"><div className="sticky top-[120px] h-[calc(100dvh-136px)] max-h-[680px]"><SystemPreview flow={d} activeStep={activeStep} reached={reached} screen={panelScreen} /></div></aside>
              </div>
            </>
          )
          : activeStep === 5 ? <OfferStep flow={d} />
            : <PaymentStep flow={d} navigate={navigate} />}
      </main>

      <Dialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{t("st3_leave_q")}</DialogTitle></DialogHeader>
          <DialogFooter><Button variant="secondary" onClick={() => setLeaveOpen(false)}>{t("st3_stay")}</Button><Button onClick={() => navigate("/")}>{t("st3_leave")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ═══════════════ pipeline (steps 1–3) ═══════════════
type QDef = { id: string; step: number };
function pipelineFor(_a: StartFlowAnswers): QDef[] {
  return [
    { id: "company", step: 1 }, { id: "location", step: 1 }, { id: "users", step: 1 },
    { id: "solution", step: 2 },
    { id: "agents_intro", step: 3 }, { id: "agents_choose", step: 3 },
  ];
}
const answered = (id: string, a: StartFlowAnswers) => (a.done ?? []).includes(id);
function currentQ(d: Flow): QDef {
  const pipe = pipelineFor(d.answers);
  if (d.revisit) { const r = pipe.find((q) => q.id === d.revisit); if (r) return r; }
  return pipe.find((q) => !answered(q.id, d.answers)) ?? pipe[pipe.length - 1];
}
function currentStep(d: Flow): number {
  if (d.paid || d.step >= 6) return 6;
  if (d.revisit) return currentQ(d).step;
  if (d.step >= 4) return d.step;
  return currentQ(d).step;
}
function reachedStep(d: Flow): number {
  if (d.paid || d.step >= 6) return 6;
  const pipe = pipelineFor(d.answers);
  let maxQ = 0;
  for (const s of [1, 2, 3]) if (pipe.filter((q) => q.step === s).every((q) => answered(q.id, d.answers))) maxQ = s;
  return Math.max(maxQ, d.step, currentStep(d));
}

// ═══════════════ one question per screen, with a fixed bottom dock ═══════════════
type Draft = Record<string, unknown>;
function initDraft(id: string, a: StartFlowAnswers): Draft {
  if (id === "company") return { name: a.company_name ?? "", industry: a.industry ?? "", logo: a.logo ?? "" };
  if (id === "location") return { country: a.country ?? "", city: a.city ?? "", cityOther: "" };
  if (id === "users") return { n: a.users ?? 12 };
  return {};
}

interface Feedback { md: string; tone: "teal" | "muted"; action?: { label: string; run: () => void } }
function QuestionFlow({ flow }: { flow: Flow }) {
  const { t, language } = useApp();
  const a = flow.answers;
  const pipe = useMemo(() => pipelineFor(a), [a]);
  const q = currentQ(flow);
  const stepQs = pipe.filter((x) => x.step === q.step);
  const pos = Math.max(0, stepQs.findIndex((x) => x.id === q.id));

  // Re-init the draft at render time when the question changes (an effect would paint one stale frame first).
  const [draftFor, setDraftFor] = useState(q.id);
  const [draft, setDraft] = useState<Draft>(() => initDraft(q.id, a));
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [flash, setFlash] = useState<string[]>([]);
  if (draftFor !== q.id) { setDraftFor(q.id); setDraft(initDraft(q.id, a)); setFeedback(null); setAnswer(null); setFlash([]); }

  // The feedback line fades after 5s; the teal flash after 1s.
  useEffect(() => { if (!feedback || feedback.action) return; const id = setTimeout(() => setFeedback(null), 5000); return () => clearTimeout(id); }, [feedback]);
  useEffect(() => { if (flash.length === 0) return; const id = setTimeout(() => setFlash([]), 1000); return () => clearTimeout(id); }, [flash]);

  const d = screenFor(q.id, flow, draft, setDraft, t, flash);

  async function onBox(text: string, files: File[]) {
    const res = await runBox(q.id, text, files, flow, language, draft, t);
    if (res.kind === "filled") {
      if (res.draft) setDraft(res.draft);
      setFlash(res.flash ?? []);
      setFeedback({ md: `${t("onb_filled")} ${res.filled!.map(([l, v]) => `**${l}** ${v}`).join(" · ")}`, tone: "teal" });
      setAnswer(null);
    } else if (res.kind === "answered") { setAnswer(res.answer!); }
    else if (res.kind === "confirm") {
      setAnswer(null);
      setDraft(res.draft); // apply the already-matched part now (e.g. the industry) so the grid reflects it
      setFeedback({ md: res.prompt, tone: "muted", action: { label: t("onb_yes"), run: async () => {
        setDraft(res.yesDraft); setFlash(res.flash ?? []); await sapi.start_prefill(res.patch);
        setFeedback({ md: `${t("onb_filled")} ${res.filled.map(([l, v]) => `**${l}** ${v}`).join(" · ")}`, tone: "teal" });
      } } });
    }
    else if (res.kind === "ask") { setAnswer(null); setFeedback({ md: res.prompt, tone: "muted" }); }
    else if (res.kind === "not_offered") { /* api set the stop path; the screen switches */ }
    else { setFeedback({ md: t("onb_not_understood"), tone: "muted" }); setAnswer(null); }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="mx-auto w-full min-h-0 max-w-[760px] flex-1 overflow-y-auto px-4 pb-2">
        <StepProgress pos={pos} total={stepQs.length} />
        <div key={q.id} className="onb-slide pt-2">
          {d.title && <h1 className="truncate text-[26px] font-bold leading-tight">{d.title}</h1>}
          {d.helper && <p className="mt-1 truncate text-muted-foreground">{d.helper}</p>}
          <div className={d.title ? "mt-2" : ""}>{d.content}</div>
        </div>
        {!d.box && (
          <div className="mt-4 flex items-center justify-between">
            {d.back ? <Button variant="secondary" className="!text-primary" onClick={d.back}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("st3_back")}</Button> : <span />}
            <Button disabled={d.nextDisabled} onClick={d.next}>{t("st3_next")} <ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
          </div>
        )}
      </div>
      {d.box && <Dock back={d.back} next={d.next} nextDisabled={d.nextDisabled} placeholder={loc(CHAT_PLACEHOLDER[q.id], language)}
        feedback={feedback} answer={answer} onClearAnswer={() => setAnswer(null)} onDismissFeedback={() => setFeedback(null)} onBox={onBox} />}
    </div>
  );
}

function StepProgress({ pos, total }: { pos: number; total: number }) {
  const { t } = useApp();
  if (total <= 1) return <div className="py-1" />;
  return (
    <div className="flex items-center gap-3 py-2">
      <div className="flex flex-1 gap-1">{Array.from({ length: total }).map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < pos ? "bg-primary" : i === pos ? "bg-primary/40" : "bg-muted"}`} />)}</div>
      <span className="shrink-0 text-xs text-muted-foreground">{fill(t("st3_q_of"), { n: pos + 1, total })}</span>
    </div>
  );
}

interface ScreenDesc { title: string; helper?: string; content: ReactNode; back?: () => void; next: () => void; nextDisabled: boolean; box: boolean }
function screenFor(id: string, flow: Flow, draft: Draft, setDraft: (d: Draft) => void, t: (k: string) => string, flash: string[]): ScreenDesc {
  if (id === "company") {
    const valid = !!(draft.name as string)?.trim() && !!draft.industry;
    // Every industry follows the same path — any pick proceeds (falling back to ServeFast). The logo is optional.
    const goNext = () => sapi.start_advance("company", { company_name: (draft.name as string).trim(), industry: draft.industry as string, logo: (draft.logo as string) || undefined });
    return {
      title: t("st6_company_t"), box: true,
      content: (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="co-name" className="text-sm font-semibold">{t("st7_name_label")}</Label>
            <div className="flex items-stretch gap-2">
              <LogoUpload value={draft.logo as string} onPick={(url) => { setDraft({ ...draft, logo: url }); sapi.start_prefill({ logo: url || undefined }); }} />
              <Input id="co-name" autoFocus value={draft.name as string} onChange={(e) => { const v = e.target.value; setDraft({ ...draft, name: v }); sapi.start_prefill({ company_name: v }); }} placeholder={t("st7_name_ph")} className={`h-11 flex-1 ${flash.includes("name") ? "onb-fill-flash" : ""}`} />
            </div>
          </div>
          <IndustryGrid value={draft.industry as string} onPick={(k) => { setDraft({ ...draft, industry: k }); sapi.start_prefill({ industry: k }); }} flash={flash.includes("industry")} />
        </div>
      ),
      next: goNext, nextDisabled: !valid,
    };
  }
  if (id === "location") {
    const valid = !!draft.country;
    return {
      title: t("st6_loc_t"), helper: t("st6_loc_h"), box: true,
      content: <div className={flash.includes("location") ? "onb-fill-flash rounded-xl" : ""}><LocationInput draft={draft} setDraft={setDraft} /></div>,
      back: () => sapi.start_back("location"),
      next: () => sapi.start_advance("location", { country: draft.country as string, city: "" }),
      nextDisabled: !valid,
    };
  }
  if (id === "users") {
    const n = draft.n as number;
    return {
      title: t("st6_users_t"), helper: t("st6_users_h"), box: true,
      content: <div className={flash.includes("users") ? "onb-fill-flash rounded-xl" : ""}><UsersInput draft={draft} setDraft={setDraft} /></div>,
      back: () => sapi.start_back("users"),
      next: () => sapi.start_advance("users", { users: Math.min(300, n) }),
      nextDisabled: !(n > 0),
    };
  }
  if (id === "solution") {
    return {
      title: "", box: false, content: <SolutionExplainer flow={flow} />,
      back: () => sapi.start_back("solution"),
      next: () => sapi.start_advance("solution"),
      nextDisabled: false,
    };
  }
  if (id === "agents_intro") {
    const want = flow.answers.want_agents;
    return {
      title: "", box: true, content: <AgentsIntro flow={flow} />,
      back: () => sapi.start_back("agents_intro"),
      next: () => (want === "no" ? sapi.start_skip_agents() : sapi.start_advance("agents_intro")),
      nextDisabled: !want,
    };
  }
  // agents_choose
  return {
    title: "", box: true, content: <AgentsChoose flow={flow} />,
    back: () => sapi.start_revisit("agents_intro"),
    next: () => sapi.start_finish_agents(),
    nextDisabled: false,
  };
}

// The dock — Back/Next + the message box, sticky at the bottom of the question column (O9 §1/§2.2), with a
// soft fade to the page background so content dissolves into it (not the solid bar they rejected).
function Dock({ back, next, nextDisabled, placeholder, feedback, answer, onClearAnswer, onDismissFeedback, onBox }: {
  back?: () => void; next: () => void; nextDisabled: boolean; placeholder: string;
  feedback: Feedback | null; answer: string | null; onClearAnswer: () => void; onDismissFeedback: () => void; onBox: (text: string, files: File[]) => void;
}) {
  const { t } = useApp();
  return (
    <div className="mx-auto w-full max-w-[760px] shrink-0 space-y-2 px-4 pb-4 pt-2">
      <div className={`flex min-h-5 items-start gap-1.5 text-sm ${feedback?.tone === "muted" ? "text-muted-foreground" : "text-[#11BF9D]"}`}>
        {feedback && <>
          <Check className="mt-0.5 h-4 w-4 shrink-0" /> <span><MdLine text={feedback.md} /></span>
          {feedback.action && <>
            <button onClick={feedback.action.run} className="ms-1 shrink-0 rounded-full border border-primary px-2.5 py-0.5 text-xs font-semibold text-primary hover:bg-primary/10">{feedback.action.label}</button>
            <button onClick={onDismissFeedback} aria-label={t("iw_cancel")} className="shrink-0 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
          </>}
        </>}
      </div>
      {answer && (
        <div className="flex items-start gap-2 rounded-xl border border-border bg-card p-3 text-sm">
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-border"><SenaiyMark className="h-3.5 w-3.5" /></span>
          <p className="line-clamp-3 min-w-0 flex-1">{answer}</p>
          <button onClick={onClearAnswer} aria-label={t("iw_cancel")} className="shrink-0 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>
      )}
      <div className="flex items-center justify-between">
        {back ? <Button variant="secondary" className="!text-primary" onClick={back}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("st3_back")}</Button> : <span />}
        <Button disabled={nextDisabled} onClick={next}>{t("st3_next")} <ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
      </div>
      <SenaiyBox placeholder={placeholder} onSubmit={onBox} />
    </div>
  );
}

// ── the message-box brain (O7 §3) — fills inputs, answers questions, or routes to the stop path ──
type BoxResult =
  | { kind: "filled"; draft?: Draft; filled: [string, string][]; flash?: string[] }
  | { kind: "answered"; answer: string }
  // a short prompt asking the user to confirm a guess. `draft` is applied NOW (e.g. the already-matched industry);
  // "Yes" then applies `yesDraft` + `patch` (the confirmed value). O12 §2/§4.
  | { kind: "confirm"; prompt: string; draft: Draft; yesDraft: Draft; patch: Partial<StartFlowAnswers>; filled: [string, string][]; flash?: string[] }
  // a short prompt asking the user to clarify (e.g. "Which city in Egypt?") — no fill (O12 §4)
  | { kind: "ask"; prompt: string }
  | { kind: "not_offered" }
  | { kind: "not_understood" };

// ── industry matching from config aliases + shortName + name, spelling-tolerant (O11 §3.3) ──
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
function lev(a: string, b: string): number {
  const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
// A normalised, space-padded copy for whole-word containment checks.
const padded = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim()} `;
function matchIndustry(text: string): { ind: typeof INDUSTRIES[number]; score: number } | undefined {
  const tw = words(text); const lcPad = padded(text); let best: { ind: typeof INDUSTRIES[number]; score: number } | null = null;
  for (const ind of INDUSTRIES) {
    const terms = [ind.name.en, ind.name.ar, ind.shortName?.en, ind.shortName?.ar, ...(ind.aliases ?? [])].filter(Boolean) as string[];
    let score = 0;
    for (const term of terms) {
      const tl = term.toLowerCase();
      if (tl.includes(" ")) { if (lcPad.includes(` ${tl} `)) score += 2; continue; }
      if (tw.some((w) => w === tl || (w.length >= 5 && tl.length >= 5 && lev(w, tl) <= 2))) score += 1;
    }
    if (score > 0 && (!best || score > best.score)) best = { ind, score };
  }
  return best ?? undefined;
}
// countries + cities across ALL markets (O11 §3.4) — whole-word containment on a space-padded string
// Full-word aliases (matched case-insensitively as a whole word). "saudi"/"emirates" live here; the 2–3 letter
// codes below are CAPS-gated so "us" in a sentence never becomes a country (O12 §4).
const COUNTRY_ALIAS: Record<string, string> = { saudi: "SA", "saudi arabia": "SA", emirates: "AE", "السعودية": "SA", "الإمارات": "AE", "مصر": "EG", "عمان": "OM", "قطر": "QA", "الكويت": "KW", "البحرين": "BH", "الأردن": "JO" };
// Short codes that match ONLY when written in CAPS (as a word) or as the whole CAPS message.
const SHORT_ALIAS: Record<string, string> = { US: "US", USA: "US", UK: "GB", KSA: "SA", UAE: "AE" };
let _countryIdx: Record<string, string> | null = null;
function countryIndex() { if (_countryIdx) return _countryIdx; _countryIdx = { ...COUNTRY_ALIAS }; for (const c of allCountries()) _countryIdx[c.name.toLowerCase()] = c.code; return _countryIdx; }
function matchCountry(text: string): { code: string; name: string } | null {
  const raw = text.trim();
  // short aliases: a CAPS whole word in the message, or the whole trimmed message in CAPS
  for (const [al, code] of Object.entries(SHORT_ALIAS)) {
    if (raw === al || new RegExp(`(^|\\s)${al}($|\\s)`).test(raw)) { const c = countryByCode(code); return { code, name: c?.name ?? code }; }
  }
  const lcPad = padded(text);
  const hit = Object.entries(countryIndex()).filter(([n]) => lcPad.includes(` ${n} `)).sort((a, b) => b[0].length - a[0].length)[0];
  if (!hit) return null; const c = countryByCode(hit[1]); return { code: hit[1], name: c?.name ?? hit[1] };
}
let _cityIdx: Record<string, { country: string; name: string }> | null = null;
function cityIndex() {
  if (_cityIdx) return _cityIdx; _cityIdx = {};
  const countryNames = new Set(Object.keys(countryIndex())); // a country name can never be a city (O12 §4)
  for (const c of allCountries()) for (const name of citiesOf(c.code)) { const k = name.toLowerCase(); if (!_cityIdx[k] && k.length >= 4 && !countryNames.has(k)) _cityIdx[k] = { country: c.code, name }; }
  return _cityIdx;
}
function matchCity(text: string): { country: string; name: string } | null {
  const lcPad = padded(text);
  let best: { country: string; name: string } | null = null; let len = 0;
  for (const [k, v] of Object.entries(cityIndex())) if (k.length > len && lcPad.includes(` ${k} `)) { best = v; len = k.length; }
  return best;
}
const planFromText = (text: string): string | null =>
  /\b(full.?time|full|كامل)\b/i.test(text) ? "full_time" : /\b(part.?time|regular|منتظم)\b/i.test(text) ? "part_time" : /\b(on.?call|light|خفيف)\b/i.test(text) ? "on_call" : null;
const isQuestion = (text: string) => /\?\s*$|^\s*(what|how|which|who|why|difference|can |do |does |ما |كيف |أي |الفرق|هل )/i.test(text);
const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
// agent keyword hints (for screen 1 "mostly for customer messages")
const AGENT_KEYWORDS: [RegExp, string][] = [
  [/\b(customer|message|support|service|chat|whatsapp|reply)/i, "agent-customer-service"],
  [/\b(sales|lead|deal|quote|quotation|pipeline)/i, "agent-sales"],
  [/\b(operation|deadline|ticket|request|assign|sla)/i, "agent-operations"],
  [/\b(document|audit|match|compliance)/i, "agent-matching"],
];
const APP_GROUP_RE: [RegExp, string][] = [[/\bcrm\b/i, "ca-crm"], [/\bomni|channel|inbox\b/i, "ca-omni"], [/\bticket/i, "ca-ticket"], [/\bservice/i, "ca-service"]];
function agentMatches(o: sapi.AgentOption, text: string): boolean {
  const lc = text.toLowerCase();
  if ([o.name.en, o.name.ar].some((n) => n && lc.includes(n.toLowerCase()))) return true;
  const kw = AGENT_KEYWORDS.find(([re]) => re.test(text)); return kw?.[1] === o.id;
}

async function runBox(id: string, text: string, files: File[], flow: Flow, language: "ar" | "en", draft: Draft, t: (k: string) => string): Promise<BoxResult> {
  const v = text.trim();
  const L = (k: string) => t(k); // field labels for the "Filled in" line

  // 1 — a question → an answer card (inputs don't change)
  if (v && isQuestion(v)) {
    const planLines: string[] = [];
    if (/\b(on.?call|خفيف)/i.test(v)) planLines.push(`${t("st5_oncall")}: ${t("st5_oncall_d")}`);
    if (/\b(part.?time|منتظم)/i.test(v)) planLines.push(`${t("st5_parttime")}: ${t("st5_parttime_d")}`);
    if (/\b(full.?time|كامل)/i.test(v)) planLines.push(`${t("st5_fulltime")}: ${t("st5_fulltime_d")}`);
    if (/\bdifference\b|\bالفرق\b/i.test(v) && planLines.length < 2) { planLines.length = 0; planLines.push(`${t("st5_oncall")}: ${t("st5_oncall_d")}`, `${t("st5_parttime")}: ${t("st5_parttime_d")}`); }
    if (planLines.length) return { kind: "answered", answer: planLines.join("\n") };
    const m = matchIndustry(v); if (m) return { kind: "answered", answer: loc(m.ind.desc, language) };
    return { kind: "not_understood" };
  }

  if (id === "company") {
    if (files.length > 0) { // a company profile → the prototype fills Rihlat Travel + Travel and tourism
      await sapi.start_prefill({ company_name: "Rihlat Travel", industry: "travel" });
      return { kind: "filled", draft: { ...draft, name: "Rihlat Travel", industry: "travel" }, filled: [[L("st7_name_label"), "Rihlat Travel"], [L("st7_industry_label"), loc(industryShort(industryByKey("travel")), language)]], flash: ["name", "industry"] };
    }
    if (!v) return { kind: "not_understood" };
    const m = matchIndustry(v); const ind = m?.ind;
    // Education specifically routes to "not offered yet" (O11 §3.3); other matches fill.
    if (ind?.key === "education") { await sapi.start_prefill({ industry_text: v }); await sapi.start_set_path("not_open"); return { kind: "not_offered" }; }

    // ── O12 §2 — parse name vs. industry by ordered rules ──
    const nameEmpty = !((draft.name as string) ?? "").trim();
    // (a) an explicit name cue → the name is the words after it, up to a comma / " and " / " a " / " an " / end
    const cueM = v.match(/(?:\bwe'?re\b|\bwe are\b|\bcompany(?:'s| is)?\b|\bname(?:'s| is)?\b|\bcalled\b|\bnamed\b|اسم(?:ها|نا)?|شركت(?:ي|نا))\s+(.+)$/i);
    let cueName = "";
    if (cueM) {
      cueName = cueM[1].split(/\s*,\s*|،| and | و | a | an | the /i)[0].trim().replace(/[.،]+$/, "").trim();
      if (/^(a|an|the)\b/i.test(cueName)) cueName = ""; // "we are a travel agency" → a description, not a name
      cueName = words(cueName).length > 5 ? "" : cueName;
    }
    // (b) industry-intent words ("we sell…", "our business…") → treat the message as industry-only, never a name
    const intent = /\b(we (make|run|sell|do|provide|offer|build|operate)|our (business|company|industry|field|sector|work)|in the .+ (business|industry|sector)|نصنع|نبيع|نقدّم|نعمل|مجال|قطاع|شركة .*تعمل)\b/i.test(v);

    const filled: [string, string][] = []; const nd: Draft = { ...draft }; const flashKeys: string[] = []; const patch: Partial<StartFlowAnswers> = {};
    // industry fills whenever matched
    if (ind) { nd.industry = ind.key; patch.industry = ind.key; filled.push([L("st7_industry_label"), loc(industryShort(ind), language)]); flashKeys.push("industry"); }

    if (cueName) {
      // an explicit cue always sets the name (a cue may overwrite a filled name)
      nd.name = cueName; patch.company_name = cueName; filled.push([L("st7_name_label"), cueName]); flashKeys.push("name");
      await sapi.start_prefill(patch);
      return { kind: "filled", draft: nd, filled, flash: flashKeys };
    }
    // (c) a short phrase that ALSO matched an industry (e.g. "Rihlat Travel") → confirm it as the name
    if (ind && nameEmpty && !intent && words(v).length >= 1 && words(v).length <= 4) {
      if (Object.keys(patch).length) await sapi.start_prefill(patch); // persist the industry now; confirm only the name
      return { kind: "confirm", prompt: fill(t("onb_confirm_name"), { name: v.trim() }),
        draft: nd, yesDraft: { ...nd, name: v.trim() }, patch: { company_name: v.trim() }, filled: [[L("st7_name_label"), v.trim()]], flash: ["name"] };
    }
    // (d) a bare name: 1–4 words, no industry match, no intent word, and the name is still empty
    if (!ind && !intent && nameEmpty && words(v).length >= 1 && words(v).length <= 4) {
      nd.name = v.trim(); patch.company_name = v.trim(); filled.push([L("st7_name_label"), v.trim()]); flashKeys.push("name");
    }

    if (filled.length === 0) {
      // described a business we don't serve yet → not offered (e.g. "we make furniture")
      if (intent) { await sapi.start_prefill({ industry_text: v }); await sapi.start_set_path("not_open"); return { kind: "not_offered" }; }
      return { kind: "not_understood" };
    }
    // Persist to the ONE store so the preview / % / hint / Senaiy react immediately (O12 §1).
    await sapi.start_prefill(patch);
    return { kind: "filled", draft: nd, filled, flash: flashKeys };
  }

  if (id === "location") {
    if (!v) return { kind: "not_understood" };
    const countryLabel = (code: string, name: string): [string, string][] => [[t("st3_country"), name || countryByCode(code)?.name || code]];
    // A city mention still resolves to its country (city itself is no longer collected).
    const city = matchCity(v);
    if (city) {
      const nd: Draft = { ...draft, country: city.country, city: "", cityOther: "" };
      await sapi.start_prefill({ country: city.country, city: "" });
      return { kind: "filled", draft: nd, filled: countryLabel(city.country, countryByCode(city.country)?.name ?? city.country), flash: ["location"] };
    }
    const co = matchCountry(v);
    if (co) {
      const nd: Draft = { ...draft, country: co.code, city: "", cityOther: "" };
      await sapi.start_prefill({ country: co.code, city: "" });
      return { kind: "filled", draft: nd, filled: countryLabel(co.code, co.name), flash: ["location"] };
    }
    return { kind: "not_understood" };
  }
  if (id === "users") {
    // the first number in the message (bare "25", "team of 25", "25 employees" …) — O12 follow-up
    const m = toLatinDigits(v).match(/\d+/);
    const num = m ? Number(m[0]) : 0;
    if (num > 0) { const u = Math.min(300, Math.max(1, num)); await sapi.start_prefill({ users: u }); return { kind: "filled", draft: { ...draft, n: u }, filled: [[t("st6_users_label"), String(u)]], flash: ["users"] }; }
    return { kind: "not_understood" };
  }
  if (id === "agents_intro") {
    if (/\b(no|not now|لا|ليس الآن)\b/i.test(v)) { await sapi.start_set_want_agents("no"); return { kind: "filled", filled: [[t("st5_q1_t"), t("st5_not_now")]] }; }
    if (/\b(yes|yeah|sure|نعم|أجل)\b/i.test(v) || AGENT_KEYWORDS.some(([re]) => re.test(v))) {
      await sapi.start_set_want_agents("yes");
      const filled: [string, string][] = [[t("st5_q1_t"), t("st5_yes")]];
      const hit = AGENT_KEYWORDS.find(([re]) => re.test(v));
      if (hit) { await sapi.start_toggle_agent(hit[1], true); const ag = (await sapi.get_agent_options()).find((o) => o.id === hit[1]); if (ag) filled.push([t("st6_added"), loc(ag.name, language)]); }
      return { kind: "filled", filled };
    }
    return { kind: "not_understood" };
  }
  // ── agents_choose — add/remove/all/plan commands (O11 §3.5) ──
  const opts = await sapi.get_agent_options();
  const remove = /\b(remove|drop|delete|أزل|احذف|اشطب)\b/i.test(v);
  const plan = planFromText(v);
  let targets: sapi.AgentOption[] = [];
  if (/\ball\b|\bكل\b|\bجميع\b/i.test(v)) {
    const grp = APP_GROUP_RE.find(([re]) => re.test(v));
    targets = grp ? opts.filter((o) => o.app === grp[1]) : opts;
  } else {
    targets = opts.filter((o) => agentMatches(o, v));
  }
  if (targets.length === 0) {
    // "make them full-time" with no agent named → apply to the agents already added
    if (plan) { const added = opts.filter((o) => o.plan); for (const o of added) await sapi.start_set_agent_plan(o.id, plan); if (added.length) return { kind: "filled", filled: [[t("st6_added"), `${added.length} · ${t(plan === "on_call" ? "st5_oncall" : plan === "part_time" ? "st5_parttime" : "st5_fulltime")}`]] }; }
    return { kind: "not_understood" };
  }
  for (const o of targets) { if (remove) await sapi.start_toggle_agent(o.id, false); else { await sapi.start_toggle_agent(o.id, true); if (plan) await sapi.start_set_agent_plan(o.id, plan); } }
  const names = targets.map((o) => loc(o.name, language)).join("، ");
  void flow;
  return { kind: "filled", filled: [[remove ? t("st3_remove") : t("st6_added"), names + (plan && !remove ? ` · ${t(plan === "on_call" ? "st5_oncall" : plan === "part_time" ? "st5_parttime" : "st5_fulltime")}` : "")]] };
}

// Optional 44×44 company-logo upload beside the name field (O10 §2). No logo → the preview keeps the initials.
function LogoUpload({ value, onPick }: { value?: string; onPick: (dataUrl: string) => void }) {
  const { t } = useApp();
  const ref = useRef<HTMLInputElement>(null);
  const take = (f?: File) => { if (!f) return; if (f.size > 2 * 1024 * 1024) { toast.error("Max 2 MB"); return; } const r = new FileReader(); r.onload = () => onPick(r.result as string); r.readAsDataURL(f); };
  return (
    <TooltipProvider delayDuration={300}><Tooltip><TooltipTrigger asChild>
      <button type="button" onClick={() => ref.current?.click()} aria-label={t("st7_logo_tip")}
        className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-border text-muted-foreground hover:border-primary/50 hover:text-primary">
        <input ref={ref} type="file" accept="image/png,image/svg+xml,image/jpeg" className="hidden" onChange={(e) => take(e.target.files?.[0])} />
        {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <ImagePlus className="h-5 w-5" />}
        {value && <span role="button" aria-label={t("st3_remove")} onClick={(e) => { e.stopPropagation(); onPick(""); }} className="absolute end-0.5 top-0.5 grid h-4 w-4 place-items-center rounded-full bg-background/80 text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></span>}
      </button>
    </TooltipTrigger><TooltipContent>{t("st7_logo_tip")}</TooltipContent></Tooltip></TooltipProvider>
  );
}

// Industry grid (O10 §2) — Industry label + 240px search on one row; a fixed 3-column, 38px grid.
function IndustryGrid({ value, onPick, flash }: { value: string; onPick: (k: string) => void; flash?: boolean }) {
  const { t, language } = useApp();
  const [q, setQ] = useState("");
  const list = INDUSTRIES.filter((i) => loc(i.name, language).toLowerCase().includes(q.toLowerCase()) || i.name.ar.includes(q));
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Label className="text-sm font-semibold">{t("st7_industry_label")}</Label>
        <div className="relative ms-auto w-[240px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("st3_search_industry")} className="h-9 ps-9" />
        </div>
      </div>
      {list.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">{t("onb_not_listed")}</p>
      ) : (
        <TooltipProvider delayDuration={300}>
          {/* chips whose width fits their own text, wrapping onto the next line (O11 §2) — no truncation */}
          <div className="flex flex-wrap gap-1.5">
            {list.map((i) => {
              const on = value === i.key;
              return (
                <Tooltip key={i.key}><TooltipTrigger asChild>
                  {/* clicking the selected chip again deselects it (O11 §1.3) */}
                  <button onClick={() => onPick(on ? "" : i.key)} className={`flex h-9 items-center gap-2 whitespace-nowrap rounded-xl border px-3 text-sm font-semibold ${on ? `border-primary bg-primary/10 ${flash ? "onb-fill-flash" : ""}` : "border-border hover:border-primary/50"}`}>
                    <Icon name={i.icon} className="h-4 w-4 shrink-0 text-primary" />
                    <span>{loc(industryShort(i), language)}</span>
                    {on && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </button>
                </TooltipTrigger><TooltipContent>{loc(i.desc, language)}</TooltipContent></Tooltip>
              );
            })}
          </div>
        </TooltipProvider>
      )}
    </div>
  );
}

// The stop screen — the client's industry isn't offered for self-service yet (O7 §3/§5.4).
function StopScreen({ flow }: { flow: Flow }) {
  const { t, language } = useApp();
  const ind = industryByKey(flow.answers.industry);
  const what = ind ? loc(ind.name, language) : (flow.answers.industry_text ?? "");
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center justify-center px-4 py-10 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-primary/10"><SenaiyMark className="h-8 w-8" /></span>
      <h1 className="text-[26px] font-bold">{t("onb_stop_t")}</h1>
      <p className="mt-2 text-muted-foreground">{fill(t("onb_stop_b"), { what })}</p>
      <div className="mt-6 flex gap-2">
        <Button variant="secondary" onClick={() => { sapi.start_set_path(undefined); sapi.start_revisit("company"); }}>{t("st3_back")}</Button>
      </div>
    </div>
  );
}
function LocationInput({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
  const { t } = useApp();
  const countries = useMemo(() => allCountries().map((c) => ({ value: c.code, label: `${c.name}`, keywords: c.code })), []);
  const flagFor = (code: string) => <span className="flex items-center gap-2"><Flag code={code} /> {countryByCode(code)?.name}</span>;
  return (
    <div className="space-y-1.5"><Label>{t("st3_country")}</Label>
      <SearchSelect value={draft.country as string} onChange={(v) => { setDraft({ ...draft, country: v, city: "", cityOther: "" }); sapi.start_prefill({ country: v, city: "" }); }} options={countries} placeholder={t("st3_search_country")} renderValue={(v) => flagFor(v)} renderOption={(o) => flagFor(o.value)} /></div>
  );
}

// The Users screen — a full-width number with the size-tier range chips under it (O6 follow-up).
function UsersInput({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
  const n = draft.n as number;
  const chips = SIZE_CHIPS.map((s) => ({ label: `${s.min}–${s.max}`, set: s.min, active: (v: number) => v >= s.min && v <= s.max }));
  return <NumberField value={Math.min(300, n)} onChange={(v) => { const u = Math.min(300, Math.max(1, v)); setDraft({ ...draft, n: u }); sapi.start_prefill({ users: u }); }} chips={chips} />;
}

// ═══════════════ Step 2 — Your solution (industry package explained) ═══════════════
function SolutionExplainer({ flow }: { flow: Flow }) {
  const { t, language } = useApp();
  const sol = useApi(["get_solution", flow.answers.industry], sapi.get_solution).data;
  const indName = industryByKey(flow.answers.industry) ? loc(industryByKey(flow.answers.industry)!.name, language) : "";
  if (!sol) return null;
  return (
    <div className="space-y-3">
      <h1 className="truncate text-[26px] font-bold leading-tight">{fill(t("st6_fits_t"), { industry: indName })}</h1>
      {/* package card — compact, ~84px */}
      <Card className="overflow-hidden">
        <CardContent className="p-3.5">
          <div className="flex items-center gap-3">
            {appLogo(sol.logo_key) && <img src={appLogo(sol.logo_key)} alt="" className="h-10 w-10 shrink-0 rounded-xl object-contain" />}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2"><span className="text-lg font-bold">{loc(sol.name, language)}</span><span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{t("st6_your_pkg")}</span></div>
              {sol.headline && <p className="truncate text-[15px] font-semibold">{loc(sol.headline, language)}</p>}
              {sol.description && <p className="truncate text-[13px] text-muted-foreground">{loc(sol.description, language)}</p>}
            </div>
          </div>
        </CardContent>
      </Card>
      {/* app cards — 2 × 2, each ~140px: logo + name + tagline, then 3 one-line benefits */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {sol.apps.map((ap) => (
          <Card key={ap.id}><CardContent className="space-y-2 p-3.5">
            <div className="flex items-center gap-2.5">
              {appLogo(ap.logo_key) && <img src={appLogo(ap.logo_key)} alt="" className="h-8 w-8 shrink-0 rounded-lg object-contain" />}
              <div className="min-w-0">
                <div className="truncate text-[15px] font-bold leading-tight">{loc(ap.name, language)}</div>
                {ap.summary && <div className="truncate text-xs text-muted-foreground">{loc(ap.summary, language)}</div>}
              </div>
            </div>
            <ul className="space-y-1">
              {ap.benefits.map((b, i) => <li key={i} className="flex items-center gap-2 text-[13px]"><Check className="h-4 w-4 shrink-0 text-[#11BF9D]" /> <span className="truncate">{loc(b, language)}</span></li>)}
            </ul>
          </CardContent></Card>
        ))}
      </div>
    </div>
  );
}

// ═══════════════ Step 3 — Your AI agents ═══════════════
function OptionCard({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={`rounded-xl border p-4 text-start text-sm ${active ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"}`}>{children}</button>;
}
function AgentsIntro({ flow }: { flow: Flow }) {
  const { t, language } = useApp();
  const offer = useApi(["get_offer", "agpkg", JSON.stringify(flow.agent_plans)], sapi.get_offer).data;
  const pkgNames = (offer?.items.filter((i) => i.on) ?? []).map((i) => loc(i.name, language)).join(language === "ar" ? "، " : ", ");
  return (
    <div className="space-y-5">
      <div><h1 className="text-[28px] font-bold">{t("st5_q1_t")}</h1><p className="mt-1 text-muted-foreground">{fill(t("st5_q1_h"), { pkgs: pkgNames })}</p></div>
      <div className="grid gap-2 sm:grid-cols-2">
        <OptionCard active={flow.answers.want_agents === "yes"} onClick={() => sapi.start_set_want_agents("yes")}>{t("st5_yes")}</OptionCard>
        <OptionCard active={flow.answers.want_agents === "no"} onClick={() => sapi.start_set_want_agents("no")}>{t("st5_not_now")}</OptionCard>
      </div>
    </div>
  );
}
function AgentsChoose({ flow }: { flow: Flow }) {
  const { t, language } = useApp();
  const sol = useApi(["get_solution", flow.answers.industry], sapi.get_solution).data;
  const opts = useApi(["get_agent_options", JSON.stringify(flow.agent_plans)], sapi.get_agent_options).data ?? [];
  const appMeta = useMemo(() => {
    const m: Record<string, { name: Loc; logo?: string }> = {};
    (sol?.apps ?? []).forEach((ap) => { m[ap.id] = { name: ap.name, logo: ap.logo_key }; });
    return m;
  }, [sol]);
  const groups = (sol?.apps ?? []).map((ap) => ({ app: ap.id, meta: appMeta[ap.id], items: opts.filter((o) => o.app === ap.id) })).filter((g) => g.items.length);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[28px] font-bold">{t("st5_choose_t")}</h1>
        {sol && <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{appLogo(sol.logo_key) && <img src={appLogo(sol.logo_key)} alt="" className="h-4 w-4 rounded object-contain" />} {loc(sol.name, language)}</span>}
      </div>
      {groups.map((g) => (
        <div key={g.app} className="space-y-2">
          <div className="flex items-center gap-2"><span className="grid h-6 w-6 shrink-0 place-items-center">{appLogo(g.meta?.logo) ? <img src={appLogo(g.meta!.logo)} alt="" className="h-full w-full object-contain" /> : null}</span><h2 className="text-sm font-bold">{loc(g.meta?.name ?? { ar: "", en: "" }, language)}</h2></div>
          {g.items.map((ag) => <AgentCard key={ag.id} ag={ag} appMeta={appMeta} />)}
        </div>
      ))}
    </div>
  );
}
function AgentCard({ ag, appMeta }: { ag: sapi.AgentOption; appMeta: Record<string, { name: Loc; logo?: string }> }) {
  const { t, language } = useApp();
  const added = !!ag.plan;
  const PLANS = [["on_call", "st5_oncall", "st5_oncall_d"], ["part_time", "st5_parttime", "st5_parttime_d"], ["full_time", "st5_fulltime", "st5_fulltime_d"]] as const;
  const alsoNames = ag.also_in.map((id) => loc(appMeta[id]?.name ?? { ar: "", en: "" }, language)).filter(Boolean).join(language === "ar" ? "، " : ", ");
  return (
    <div className={`rounded-xl border p-4 ${added ? "border-[#11BF9D]/50" : "border-border"}`}>
      <div className="flex items-start gap-3">
        <Avatar name={loc(ag.name, language)} src={ag.avatar} lg />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{loc(ag.name, language)}</div>
          <div className="text-sm text-muted-foreground">{loc(ag.sentence, language)}</div>
          {alsoNames && <div className="mt-1 text-xs text-muted-foreground">{fill(t("st6_also_in"), { apps: alsoNames })}</div>}
        </div>
        {added
          ? <button onClick={() => sapi.start_toggle_agent(ag.id, false)} className="shrink-0 rounded-full border border-[#11BF9D]/50 px-3 py-1 text-xs font-medium text-[#11BF9D]"><Check className="inline h-3 w-3" /> {t("st6_added")}</button>
          : <Button size="sm" variant="secondary" className="shrink-0" onClick={() => sapi.start_toggle_agent(ag.id, true)}>{t("st6_add")}</Button>}
      </div>
      {added && (
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {PLANS.map(([key, lk, dk]) => { const on = ag.plan === key;
            return <button key={key} onClick={() => sapi.start_pick_agent_plan(ag.id, key)} className={`rounded-xl border p-3 text-start ${on ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}>
              <div className="flex items-center justify-between"><span className="text-sm font-semibold">{t(lk)}</span>{on && <Check className="h-4 w-4 text-primary" />}</div>
              <div className="mt-1 text-xs text-muted-foreground">{t(dk)}</div>
            </button>; })}
        </div>
      )}
    </div>
  );
}

function Avatar({ name, src, lg }: { name: string; src?: string; lg?: boolean }) {
  const s = lg ? "h-12 w-12 text-sm" : "h-7 w-7 text-xs";
  if (src) return <img src={src} alt="" className={`${s} shrink-0 object-contain`} />;
  return <span className={`grid ${s} shrink-0 place-items-center rounded-full bg-primary/15 font-bold text-primary`}>{name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>;
}

// ═══════════════ Step 4 — account ═══════════════
function AccountStep({ flow, navigate }: { flow: Flow; navigate: (to: string) => void }) {
  const { t } = useApp();
  const [form, setForm] = useState({ full_name: "", job_title: "", email: flow.account?.email ?? "", mobile: "", password: "" });
  const [cc, setCc] = useState(upper(flow.answers.country) ?? "SA");
  const [show, setShow] = useState(false); const [agree, setAgree] = useState(false);
  const [sent, setSent] = useState(!!flow.account && flow.account_method === "email" && !flow.verified);
  const [code, setCode] = useState(""); const [seconds, setSeconds] = useState(30);
  useEffect(() => { if (!sent) return; setSeconds(30); const id = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000); return () => clearInterval(id); }, [sent]);
  const valid = form.full_name && form.job_title && /\S+@\S+/.test(form.email) && form.mobile && form.password.length >= 8 && agree;
  const countries = useMemo(() => allCountries().map((c) => ({ value: c.code, label: `${c.name} ${c.dial}`, keywords: c.dial })), []);

  return (
    <div className="mx-auto w-full max-w-[520px] flex-1 px-4 py-8">
      <h1 className="text-[28px] font-bold">{t("st3_acc_t")}</h1><p className="mt-1 text-muted-foreground">{t("st3_acc_h")}</p>
      <Card className="mt-5"><CardContent className="space-y-3 p-5">
        {!sent ? (<>
          <F label={t("st3_full_name")} value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} />
          <F label={t("st3_job")} value={form.job_title} onChange={(v) => setForm({ ...form, job_title: v })} />
          <F label={t("st3_email")} value={form.email} onChange={(v) => setForm({ ...form, email: v })} type="email" />
          <div className="space-y-1.5"><Label>{t("st3_mobile")}</Label><div className="flex gap-2">
            <div className="w-32 shrink-0"><SearchSelect value={cc} onChange={setCc} options={countries} placeholder="+" renderValue={(v) => <span className="flex items-center gap-1.5"><Flag code={v} /> {countryByCode(v)?.dial}</span>} renderOption={(o) => <span className="flex items-center gap-1.5"><Flag code={o.value} /> {countryByCode(o.value)?.name} {countryByCode(o.value)?.dial}</span>} /></div>
            <Input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, "") })} inputMode="numeric" className="flex-1" />
          </div></div>
          <div className="space-y-1.5"><Label>{t("st3_password")}</Label><div className="relative"><Input type={show ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="pe-9" /><button onClick={() => setShow((s) => !s)} aria-label="show" className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></div>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={agree} onCheckedChange={(v) => setAgree(!!v)} /> {t("st3_agree")}</label>
          <Button disabled={!valid} className="w-full" onClick={async () => { await sapi.start_create_account(form, "email"); setSent(true); }}>{t("st3_create")}</Button>
          <button onClick={async () => { const f = { full_name: "Zeina Mohamed", job_title: "Operations Lead", email: "zeina@rihlat.sa", mobile: "500000000", password: "google-oauth" }; setForm(f); await sapi.start_create_account(f, "google"); navigate("/start/welcome"); }} className="flex w-full items-center justify-center gap-2 rounded-full border border-border bg-white py-2 text-sm font-semibold text-[#1f1f1f] hover:bg-gray-50"><GoogleG /> {t("st3_google")}</button>
        </>) : (
          <div className="space-y-3 text-center">
            <p className="text-sm">{fill(t("st3_code_sent"), { email: flow.account?.email ?? form.email })}</p>
            <CodeBoxes value={code} onChange={setCode} />
            <div><Button variant="text" size="sm" disabled={seconds > 0} onClick={() => setSeconds(30)}>{seconds > 0 ? fill(t("st3_resend_in"), { s: seconds }) : t("st3_resend")}</Button></div>
            <Button disabled={code.length !== 6} className="w-full" onClick={async () => { const r = await sapi.start_verify(code); if (!(r as { ok: boolean }).ok) { toast.error("6 digits"); return; } navigate("/start/welcome"); }}>{t("st3_verify")}</Button>
          </div>
        )}
      </CardContent></Card>
    </div>
  );
}
function F({ label, value, onChange, type }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return <div className="space-y-1.5"><Label>{label}</Label><Input value={value} type={type} onChange={(e) => onChange(e.target.value)} /></div>;
}
function CodeBoxes({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const set = (i: number, ch: string) => { const dd = ch.replace(/\D/g, "").slice(-1); const arr = value.padEnd(6, " ").split(""); arr[i] = dd || " "; onChange(arr.join("").replace(/ /g, "")); if (dd && i < 5) refs.current[i + 1]?.focus(); };
  return <div className="flex justify-center gap-2" dir="ltr">{Array.from({ length: 6 }).map((_, i) => <input key={i} ref={(el) => { refs.current[i] = el; }} value={value[i] ?? ""} inputMode="numeric" maxLength={1} onChange={(e) => set(i, e.target.value)} onKeyDown={(e) => { if (e.key === "Backspace" && !value[i] && i > 0) refs.current[i - 1]?.focus(); }} className="h-12 w-10 rounded-lg border border-border bg-background text-center text-lg font-semibold outline-none focus:border-primary" />)}</div>;
}

// ═══════════════ The success screen (O6 §6) ═══════════════
function Welcome({ flow, navigate }: { flow: Flow; navigate: (to: string) => void }) {
  const { t, direction } = useApp();
  // Snapshot "seen" at first mount, so marking it seen during this visit doesn't bounce us straight to the offer.
  const [alreadySeen] = useState(() => !!flow.welcome_seen);
  const fired = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!flow.verified || alreadySeen || fired.current) return;
    fired.current = true;
    void sapi.start_mark_welcome_seen();
    const id = setTimeout(() => {
      celebrate(cardRef.current?.getBoundingClientRect(), direction === "rtl");
    }, 450);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!flow.verified || alreadySeen) return <Navigate to="/start" replace />;

  const first = (flow.account?.full_name ?? "").split(" ")[0];
  const company = flow.answers.company_name ?? "";
  const email = flow.account?.email ?? "";
  const isGoogle = flow.account_method === "google";

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-8">
      {/* ambient aurora */}
      <div aria-hidden className="sf-hero-blob-a pointer-events-none absolute h-72 w-72 rounded-full bg-[#512195]/25 blur-3xl" />
      <div aria-hidden className="sf-hero-blob-b pointer-events-none absolute h-72 w-72 rounded-full bg-[#FE4E18]/20 blur-3xl" />
      <div className="relative z-10 w-full max-w-[920px]">
        <div ref={cardRef} className="onb-wel-card relative rounded-[28px] border border-border bg-card/70 shadow-2xl backdrop-blur-xl sf-glass md:h-[420px]">
          <div className="flex h-full flex-col md:flex-row">
            {/* Senaiy — overflows 48px above the card, clipped at its bottom */}
            <div className="relative flex shrink-0 justify-center md:w-[38%]" style={{ clipPath: "inset(-48px 0 0 0)" }}>
              <div aria-hidden className="pointer-events-none absolute bottom-0 h-80 w-80 rounded-full bg-[#512195]/35 blur-3xl" />
              <img src={senaiySuccess} alt="" className="onb-wel-senaiy relative h-[260px] self-end object-contain md:absolute md:bottom-0 md:h-[460px]" />
            </div>
            {/* text */}
            <div className="flex flex-1 flex-col justify-center px-6 py-6 text-center md:ps-6 md:pe-14 md:text-start">
              <div><span className="inline-flex items-center gap-1.5 rounded-full bg-[#11BF9D]/15 px-2.5 py-1 text-[13px] font-medium text-[#11BF9D]"><span className="onb-wel-check grid h-4 w-4 place-items-center rounded-full bg-[#11BF9D] text-white"><Check className="h-2.5 w-2.5" /></span> {t("w_chip")}</span></div>
              <h1 className="mt-4 text-[32px] font-bold leading-tight md:text-[36px]">{first ? fill(t("w_congrats"), { name: first }) : t("w_congrats_noname")}</h1>
              <p className="mt-3 text-[20px] font-semibold"><MdLine text={fill(t("w_subtitle"), { company })} /></p>
              <p className="mt-3 max-w-[44ch] text-[16px] text-foreground/75"><MdLine text={t("w_body")} /></p>
              <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground md:justify-start">{isGoogle ? <GoogleG /> : <Mail className="h-4 w-4" />} {fill(t("w_signed_in"), { email })}</div>
              <div className="mt-7">
                <Button autoFocus className="h-12 w-full px-6 text-base md:w-auto" onClick={() => navigate("/start")}>{t("w_see_offer")}</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════ Step 5 — offer ═══════════════
function OfferStep({ flow }: { flow: Flow }) {
  const { t, language } = useApp();
  const offer = useApi(["get_offer", flow.billing, flow.answers.users, JSON.stringify(flow.agent_plans)], sapi.get_offer).data;
  const [emailSent, setEmailSent] = useState(false);
  if (!offer) return null;
  const a = flow.answers;
  const perMonth = language === "ar" ? "/ش" : "/mo";
  const cur = (n: number) => money(n, language, offer.currency);
  const planName = (p: string) => t(p === "on_call" ? "st5_oncall" : p === "part_time" ? "st5_parttime" : "st5_fulltime");
  const companyName = a.company_name ?? "";
  const dlPdf = () => makePdf({
    title: `${companyName} · Your offer · ${offer.offer_id}`, subtitle: "Valid until 2026-12-08", logo: a.logo,
    sections: [
      { heading: "Every month", lines: [...offer.items.filter((i) => i.on).map((i) => ({ label: loc(i.name, "en"), value: `${fmtSar(offer.billing === "yearly" ? i.yearly : i.monthly, "en")}/mo` })), ...offer.agents.map((ag) => ({ label: `${loc(ag.name, "en")} · ${ag.plan === "on_call" ? "On-Call" : ag.plan === "part_time" ? "Part-Time" : "Full-Time"}`, value: `${fmtSar(ag.price, "en")}/mo` }))] },
      { heading: "Today, one time", lines: [{ label: "Implementation credit", value: fmtSar(offer.setup_price, "en") }, { label: `VAT ${Math.round(offer.vat_rate * 100)}%`, value: fmtSar(offer.vat_today, "en") }] },
    ],
    totals: [{ label: "Every month", value: fmtSar(offer.every_month, "en") }, { label: "Pay today", value: fmtSar(offer.pay_today, "en") }],
    filename: `${offer.offer_id}.pdf`,
  });
  return (
    <div className="mx-auto grid w-full max-w-[1200px] flex-1 grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-3">
      <section className="space-y-4 lg:col-span-2">
        <Card><CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div><h1 className="text-lg font-bold">{t("st4_offer_title")} · {offer.offer_id}</h1><p className="text-xs text-muted-foreground">{fill(t("st4_valid"), { date: "2026-12-08" })} · {t("st4_saved_auto")}</p></div>
          <div className="flex items-center gap-2"><Button variant="secondary" size="sm" onClick={dlPdf}><Download className="h-4 w-4" /> {t("st2_download_pdf")}</Button>
            {emailSent ? <span className="text-sm text-[#11BF9D]">{fill(t("st4_sent_to"), { email: maskEmail(flow.account?.email) })}</span> : <Button variant="text" size="sm" onClick={() => setEmailSent(true)}>{t("st4_email_copy")}</Button>}</div>
        </CardContent></Card>
        {/* ① about — one line (O7 §5.3); the logo when there is one (O10 §2) */}
        <Card><CardContent className="flex items-center gap-3 p-4">
          {a.logo && <img src={a.logo} alt="" className="h-8 w-8 shrink-0 rounded-lg border border-border object-contain" />}
          <div className="min-w-0 flex-1 text-sm">
            <span className="font-semibold">{companyName}</span>
            <span className="text-muted-foreground"> · {[industryByKey(a.industry) && loc(industryByKey(a.industry)!.name, language), [a.city, countryByCode(upper(a.country))?.name].filter(Boolean).join(", "), fill(t("st6_about_users"), { users: offer.users })].filter(Boolean).join(" · ")}</span>
          </div>
          <Button variant="text" size="sm" onClick={() => sapi.start_revisit("company")}>{t("st3_edit")}</Button>
        </CardContent></Card>
        {/* ② every month — solution block with named app cards (O7 §5.1) */}
        <Card><CardContent className="space-y-4 p-5">
          <h2 className="text-[16px] font-bold">{t("st4_every_solution")}</h2>
          {offer.items.filter((i) => i.on).map((it) => (
            <div key={it.id} className="space-y-3">
              <div className="flex items-start gap-3">
                {appLogo(it.logo_key) && <img src={appLogo(it.logo_key)} alt="" className="h-10 w-10 shrink-0 rounded object-contain" />}
                <div className="min-w-0 flex-1"><div className="font-semibold">{loc(it.name, language)}</div><div className="text-xs text-muted-foreground">{t("st6_your_pkg")}</div></div>
                <span className="shrink-0 font-semibold">{cur(offer.billing === "yearly" ? it.yearly : it.monthly)}<span className="text-xs font-normal text-muted-foreground">{perMonth}</span></span>
              </div>
              {it.apps.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 sm:ps-[52px]">
                  {it.apps.map((ap) => (
                    <div key={ap.id} className="flex items-start gap-2 rounded-xl border border-border p-3">
                      {appLogo(ap.logo_key) && <img src={appLogo(ap.logo_key)} alt="" className="mt-0.5 h-6 w-6 shrink-0 rounded object-contain" />}
                      <div className="min-w-0"><div className="text-sm font-semibold">{loc(ap.name, language)}</div>{ap.summary && <div className="text-xs text-muted-foreground">{loc(ap.summary, language)}</div>}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {offer.agents.length > 0 && <div className="border-t border-border pt-3">
            <div className="mb-2 flex items-center justify-between"><span className="text-sm font-medium text-muted-foreground">{t("st4_sum_agents")}</span><Button variant="text" size="sm" onClick={() => sapi.start_revisit("agents_choose")}>{t("st5_change_agents")}</Button></div>
            {offer.agents.map((ag) => {
              const appName = ag.app ? loc(offer.items.flatMap((i) => i.apps).find((ap) => ap.id === ag.app)?.name ?? { ar: "", en: "" }, language) : "";
              return (
                <div key={ag.id} className="flex flex-wrap items-center gap-2 py-1.5">
                  <Avatar name={loc(ag.name, language)} src={ag.avatar} />
                  <span className="text-sm font-medium">{loc(ag.name, language)}</span>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{planName(ag.plan)}</span>
                  {appName && <span className="text-xs text-muted-foreground">{appName}</span>}
                  <span className="ms-auto text-end text-sm"><span className="font-semibold">{cur(ag.price)}{perMonth}</span><span className="block text-xs text-muted-foreground">{fill(t("onb_credits_month"), { n: fmtNum(ag.credits, language) })}</span></span>
                </div>
              );
            })}
          </div>}
        </CardContent></Card>
        {/* ③ one-time — Implementation credit (O11 §7) */}
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-[16px] font-bold">{t("st6_one_time")}</h2>
          <div className="rounded-xl border border-border p-3">
            <div className="flex items-center justify-between text-sm"><span className="font-semibold">{t("st11_impl_credit")}</span><span className="font-semibold">{cur(offer.setup_price)}</span></div>
            <p className="mt-1 text-xs text-muted-foreground">{t("st11_impl_credit_h")}</p>
            <p className="mt-2 text-xs text-muted-foreground">{t("st11_impl_credit_note")}</p>
          </div>
        </CardContent></Card>
        {/* ④ included */}
        <Card><CardContent className="space-y-3 p-5"><h2 className="text-[16px] font-bold">{t("st4_included_sub")}</h2>
          {[["st4_inc_support", "st4_inc_support_d"], ["st4_inc_hosting", "st4_inc_hosting_d"], ["st4_inc_updates", "st4_inc_updates_d"], ["st4_inc_credits", "st4_inc_credits_d"]].map(([a2, d2]) => (
            <div key={a2} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /><div><span className="font-medium">{t(a2)}</span> <span className="text-muted-foreground">— {t(d2)}</span></div></div>
          ))}
        </CardContent></Card>
      </section>
      {/* summary */}
      <aside><div className="sticky top-[136px]"><Card><CardContent className="space-y-2 p-5 text-sm">
        <div className="mb-1 inline-flex rounded-lg border border-border p-1 text-xs">
          <button onClick={() => sapi.start_set_billing("yearly")} className={`rounded-md px-2.5 py-1 ${offer.billing === "yearly" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{t("st2_pay_yearly")}</button>
          <button onClick={() => sapi.start_set_billing("monthly")} className={`rounded-md px-2.5 py-1 ${offer.billing === "monthly" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{t("st2_pay_monthly")}</button>
        </div>
        <div className="text-xs font-medium uppercase text-muted-foreground">{t("st4_sum_every")}</div>
        <Flash k={offer.solution_month}><Row k={t("st4_sum_solution")} v={cur(offer.solution_month)} /></Flash>
        {offer.agents_month > 0 && <Flash k={offer.agents_month}><Row k={t("st4_sum_agents")} v={cur(offer.agents_month)} /></Flash>}
        <Flash k={offer.every_month}><div className="flex justify-between border-t border-border pt-1 font-bold"><span>{t("st4_sum_total")}</span><span>{cur(offer.every_month)}</span></div></Flash>
        <div className="mt-2 text-xs font-medium uppercase text-muted-foreground">{t("st6_one_time")}</div>
        <Flash k={offer.setup_price}><Row k={t("st11_impl_credit")} v={cur(offer.setup_price)} /></Flash>
        <Flash k={offer.vat_today}><Row k={fill(t("st4_sum_vat"), { pct: Math.round(offer.vat_rate * 100) })} v={cur(offer.vat_today)} /></Flash>
        <Flash k={offer.pay_today}><div className="flex justify-between border-t border-border pt-1 font-bold"><span>{t("st4_sum_pay")}</span><span>{cur(offer.pay_today)}</span></div></Flash>
        <p className="text-xs text-muted-foreground">{t("st11_not_charged_today")}</p>
        <Button className="w-full" onClick={() => sapi.start_goto(6)}>{t("st2_continue_payment")}</Button>
      </CardContent></Card></div></aside>
    </div>
  );
}
function maskEmail(e?: string) { if (!e) return ""; const [u, d] = e.split("@"); return `${u.slice(0, 2)}…@${d ?? ""}`; }
function Flash({ k, children }: { k: number; children: React.ReactNode }) {
  const [cls, setCls] = useState(""); const prev = useRef(k);
  useEffect(() => { if (prev.current !== k) { setCls("onb-flash"); const id = setTimeout(() => setCls(""), 1000); prev.current = k; return () => clearTimeout(id); } }, [k]);
  return <div className={cls}>{children}</div>;
}

// ═══════════════ Step 6 — payment (O11 §8) ═══════════════
const brandLabel = (b?: string) => (b && b in BRANDS ? BRANDS[b as Exclude<Brand, "unknown">].label : (b ?? "card"));
function PaymentStep({ flow, navigate }: { flow: Flow; navigate: (to: string) => void }) {
  const { t, language } = useApp();
  const offer = useApi(["get_offer", "pay", flow.billing], sapi.get_offer).data;
  const country = flow.answers.country?.toUpperCase();
  const cardForm = useCardForm(country);
  const [stage, setStage] = useState<"card" | "receipt" | "preparing" | "welcome">(flow.paid ? "welcome" : "card");
  const [applePay, setApplePay] = useState(false); const [prep, setPrep] = useState(0);
  useEffect(() => { if (stage !== "preparing") return; setPrep(0); const id = setInterval(() => setPrep((p) => (p < 3 ? p + 1 : p)), 1000); return () => clearInterval(id); }, [stage]);
  useEffect(() => { if (stage === "preparing" && prep >= 3) { const id = setTimeout(() => setStage("welcome"), 800); return () => clearTimeout(id); } }, [stage, prep]);
  if (!offer) return null;
  const name = (flow.account?.full_name ?? "").split(" ")[0];
  const appsList = offer.items.filter((i) => i.on).map((i) => loc(i.name, language)).join(", ");
  const cur = (n: number) => money(n, language, offer.currency);
  const amount = cur(offer.pay_today);
  const method = `${brandLabel(flow.card_brand)} •••• ${flow.card_last4 ?? "4242"}`;
  const payNow = async (card?: { brand?: string; last4?: string }) => { await sapi.start_pay(card); setStage("receipt"); };
  const doPay = async () => { if (isDeclined(cardForm.digits)) { toast.error(t("rcpt_decline")); return; } await payNow({ brand: cardForm.brand, last4: cardForm.last4 }); };
  const dlReceipt = () => makePdf({ title: `${t("rcpt_no")} · ${flow.receipt_no}`, logo: flow.answers.logo, sections: [{ lines: [{ label: t("st11_impl_credit"), value: cur(offer.setup_full) }, ...(offer.billing === "yearly" ? [{ label: t("rcpt_yearly_off"), value: `−${cur(offer.setup_full - offer.setup_price)}` }] : []), { label: fill(t("st4_sum_vat"), { pct: Math.round(offer.vat_rate * 100) }), value: cur(offer.vat_today) }] }], totals: [{ label: t("rcpt_total"), value: amount }], filename: `${flow.receipt_no}.pdf` });

  if (stage === "welcome") return <PaymentWelcome name={name} company={flow.answers.company_name ?? ""} paid={amount} monthly={cur(offer.every_month)} onReceipt={dlReceipt} onGo={() => navigate("/overview")} />;
  if (stage === "receipt") return <Receipt flow={flow} offer={offer} amount={amount} method={method} onContinue={() => setStage("preparing")} onDownload={dlReceipt} />;
  return (
    <div className="mx-auto w-full max-w-[560px] flex-1 px-4 py-6">
      <Card><CardContent className="space-y-4 p-5">
        {stage === "card" && <>
          <div><h2 className="text-xl font-bold">{fill(t("pay_title"), { amount })}</h2><p className="text-sm text-muted-foreground">{t("pay_title_sub")}</p></div>
          {applePayAllowed(country) && isAppleBrowser() && <>
            <Button variant="secondary" className="w-full bg-black text-white hover:bg-black/90" onClick={() => { setApplePay(true); setTimeout(async () => { setApplePay(false); await payNow({ brand: "apple", last4: "4242" }); }, 1500); }}>{t("st2_apple_pay")}</Button>
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />{t("pay_or_card")}<span className="h-px flex-1 bg-border" /></div>
          </>}
          {cardForm.node}
          <Button disabled={!cardForm.valid} className="w-full" onClick={doPay}>{fill(t("st2_pay_btn"), { amount })}</Button>
        </>}
        {stage === "preparing" && <div className="space-y-3 py-2"><div className="font-medium">{t("st2_preparing")}</div>
          {[t("st2_prep_1"), fill(t("st2_prep_2"), { apps: appsList }), t("st2_prep_3")].map((line, i) => <div key={i} className="flex items-center gap-2 text-sm">{prep > i ? <Check className="h-4 w-4 text-success" /> : <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}<span className={prep > i ? "" : "text-muted-foreground"}>{line}</span></div>)}</div>}
      </CardContent></Card>
      {applePay && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40"><div className="w-full max-w-md rounded-t-3xl bg-background p-6 text-center"><div className="mb-2 text-lg font-bold"> {t("st2_apple_pay")}</div><div className="text-sm text-muted-foreground">{amount}</div><div className="mt-3 text-sm">{t("st3_apple_pay_sheet")}</div><Loader2 className="mx-auto mt-3 h-6 w-6 animate-spin" /></div></div>}
    </div>
  );
}
function Row({ k, v }: { k: string; v: string }) { return <div className="flex justify-between gap-2"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>; }

// ═══════════════ The receipt (O11 §9) ═══════════════
function Receipt({ flow, offer, amount, method, onContinue, onDownload }: { flow: Flow; offer: sapi.OfferView; amount: string; method: string; onContinue: () => void; onDownload: () => void }) {
  const { t, language } = useApp();
  const cur = (n: number) => money(n, language, offer.currency);
  const company = flow.answers.company_name ?? "";
  const rows: [string, string][] = [[t("rcpt_no"), flow.receipt_no ?? "—"], [t("rcpt_offer"), flow.offer_id ?? offer.offer_id ?? "—"], [t("rcpt_billed"), company], [t("rcpt_email"), flow.account?.email ?? "—"]];
  let paidAt = flow.paid_at ?? "";
  try { paidAt = new Date((flow.paid_at ?? "").replace(" ", "T")).toLocaleString(language === "ar" ? "ar-SA" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch { /* keep raw */ }
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-4 py-6">
      <Card className="sf-glass"><CardContent className="space-y-5 p-6">
        <div className="text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-[#11BF9D]/15 text-[#11BF9D]"><Check className="h-7 w-7" /></div>
          <div className="text-lg font-semibold">{t("rcpt_success")}</div>
          <div className="text-[36px] font-bold">{amount}</div>
          <div className="mt-1 text-sm text-muted-foreground">{fill(t("rcpt_paid_on"), { date: paidAt, method })}</div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-border p-4 text-sm">
          {rows.map(([k, v]) => <div key={k} className="min-w-0"><div className="text-xs text-muted-foreground">{k}</div><div className="truncate font-medium">{v}</div></div>)}
        </div>
        <div className="space-y-1 text-sm">
          <Row k={t("st11_impl_credit")} v={cur(offer.setup_full)} />
          {offer.billing === "yearly" && <div className="flex justify-between gap-2"><span className="text-[#11BF9D]">{t("rcpt_yearly_off")}</span><span className="font-medium text-[#11BF9D]">−{cur(offer.setup_full - offer.setup_price)}</span></div>}
          <Row k={fill(t("st4_sum_vat"), { pct: Math.round(offer.vat_rate * 100) })} v={cur(offer.vat_today)} />
          <div className="flex justify-between border-t border-border pt-1 font-bold"><span>{t("rcpt_total")}</span><span>{amount}</span></div>
        </div>
        <div className="rounded-xl bg-[#25D0FE]/10 p-3 text-xs text-foreground/80">{fill(t("rcpt_sub_strip"), { monthly: cur(offer.every_month), method })}</div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="h-11" onClick={onDownload}><Download className="h-4 w-4" /> {t("rcpt_download")}</Button>
            <Button variant="text" className="h-11" onClick={() => toast.success(fill(t("st4_sent_to"), { email: maskEmail(flow.account?.email) }))}>{t("rcpt_email_btn")}</Button>
          </div>
          <Button className="h-11 px-6" onClick={onContinue}>{t("st3_continue")} <ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
        </div>
      </CardContent></Card>
    </div>
  );
}

// The post-payment hero (O7 §7) — no card, no confetti; Senaiy waving on an open page.
function PaymentWelcome({ name, company, paid, monthly, onReceipt, onGo }: { name: string; company: string; paid: string; monthly: string; onReceipt: () => void; onGo: () => void }) {
  const { t } = useApp();
  const STEPS = [
    { n: 1, title: t("w7_r1_t"), body: t("w7_r1_b"), cls: "bg-[#FE4E18] text-white border-transparent" },
    { n: 2, title: t("w7_r2_t"), body: t("w7_r2_b"), cls: "border-2 border-[#512195] text-[#512195]" },
    { n: 3, title: t("w7_r3_t"), body: fill(t("w7_r3_b"), { monthly }), cls: "border-2 border-[#512195] text-[#512195]" },
  ];
  return (
    <div className="relative flex flex-1 items-center overflow-hidden px-4 py-8">
      <div className="mx-auto grid w-full max-w-[1080px] grid-cols-1 items-center gap-8 md:grid-cols-[58%_42%]">
        {/* text */}
        <div className="order-2 space-y-4 text-center md:order-1 md:text-start">
          <div><span className="inline-flex items-center gap-1.5 rounded-full bg-[#11BF9D]/15 px-2.5 py-1 text-[13px] font-medium text-[#11BF9D]"><span className="grid h-4 w-4 place-items-center rounded-full bg-[#11BF9D] text-white"><Check className="h-2.5 w-2.5" /></span> {t("w7_chip")}</span></div>
          <h1 className="text-[32px] font-bold leading-tight md:text-[40px]">{fill(t("w7_title"), { name })}</h1>
          <p className="text-[20px]"><MdLine text={fill(t("w7_subtitle"), { company })} /></p>
          <Card className="text-start"><CardContent className="space-y-3 p-5">
            <div className="text-sm font-bold">{t("w7_next")}</div>
            {STEPS.map((s, i) => (
              <div key={s.n} className="onb-wel-row flex items-start gap-3" style={{ animationDelay: `${i * 80}ms` }}>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${s.cls}`}>{s.n}</span>
                <div><div className="text-[15px] font-semibold">{s.title}</div><div className="text-sm text-muted-foreground">{s.body}</div></div>
              </div>
            ))}
          </CardContent></Card>
          <div className="flex flex-col items-center gap-3 pt-1 md:flex-row md:items-center">
            <Button className="h-12 w-full px-6 text-base md:w-auto" onClick={onGo}>{t("w7_go")}</Button>
            <span className="text-sm text-muted-foreground"><MdLine text={fill(t("w7_paid"), { amount: paid })} /> · <button onClick={onReceipt} className="text-primary hover:underline">{t("w7_receipt")}</button></span>
          </div>
        </div>
        {/* Senaiy */}
        <div className="relative order-1 flex items-end justify-center md:order-2">
          <div aria-hidden className="pointer-events-none absolute end-0 top-1/4 h-40 w-40 rounded-full bg-[#FE4E18]/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute bottom-0 h-10 w-80 max-w-full rounded-[50%] bg-[#512195]/40 blur-[24px]" />
          <img src={senaiyWelcome} alt="" className="onb-wel-senaiy relative h-[300px] object-contain md:h-[520px]" />
        </div>
      </div>
    </div>
  );
}

