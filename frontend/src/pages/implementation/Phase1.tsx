import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, cn, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@solvfast/ui";
import { Sparkles, Check, Pencil } from "lucide-react";
import senaiyThinking from "@/assets/senaiy/senaiy-thinking.png";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { fill } from "@/lib/interpolate";
import { loc as fmtLoc } from "@/lib/format";
import { appLogo } from "@/lib/logos";
import type { ImplState, Loc } from "@/data/types";
import {
  PHASE1_TOPICS, TOTAL_QUESTIONS, Q1_INDUSTRIES, CHANNEL_OPTS, LEAD_OPTS, TOOL_OPTS, OLDDATA_OPTS,
  LOADING_LINES, configFor, emptyAnswers, type Phase1Answers, type P1Opt,
} from "@/data/implPhase1";
import QuestionCard, { type CardSpec, type CardResult } from "@/components/implementation/QuestionCard";
import Composer from "@/components/implementation/Composer";
import ImplTopBar from "./workspace/ImplTopBar";
import { IMPL_PLAN } from "@/lib/implementation/plan";

const WORK = "/system/apps/senaiy-implementation/work";
const L = (ar: string, en: string): Loc => ({ ar, en });

interface QDef { topic: number; bubble: (name: string) => string; spec: (a: Phase1Answers) => CardSpec; apply: (a: Phase1Answers, r: CardResult) => void }
type Entry =
  | { id: string; kind: "ai"; text: string; qStep?: number }
  | { id: string; kind: "user"; text: string; qStep?: number }   // answer bubbles carry their question → editable
  | { id: string; kind: "divider"; text: string }
  | { id: string; kind: "typing" };
let MID = 0; const mid = () => `p${++MID}`;
type DistOmit<T, K extends string> = T extends unknown ? Omit<T, K> : never;

export default function Phase1({ impl }: { impl: ImplState }) {
  const { t, language } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const loc = (l: Loc) => fmtLoc(l, language);
  const lc = loc;
  const company = useApi(["get_settings"], api.get_settings).data?.company?.name || "Rihlat Travel";
  const firstName = (user?.name || "").split(" ")[0] || "";

  const answers = useRef<Phase1Answers>(emptyAnswers());
  const [phase, setPhase] = useState<"intro" | "chat" | "loading">("intro");
  const [thread, setThread] = useState<Entry[]>([]);
  const [step, setStep] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);  // one editable bubble open at a time
  const [confirmInd, setConfirmInd] = useState<{ entryId: string; r: CardResult } | null>(null);  // industry-change confirm
  const [buildPct, setBuildPct] = useState(0);
  const [loadLine, setLoadLine] = useState(0);
  const mainRef = useRef<HTMLDivElement>(null);

  // ── the 9 questions (departments/services stored as EN keys; shown localized) ──
  const industryServices = (a: Phase1Answers): P1Opt[] => configFor(a.industry).services.map((s) => ({ key: s.en, label: s }));
  const industryDepts = (a: Phase1Answers): P1Opt[] => configFor(a.industry).departments.map((d) => ({ key: d.en, label: d }));
  const deptLabel = (en: string, a: Phase1Answers) => { const d = configFor(a.industry).departments.find((x) => x.en === en); return d ? lc(d) : en; };
  const svcLabel = (en: string, a: Phase1Answers) => { const s = configFor(a.industry).services.find((x) => x.en === en); return s ? lc(s) : en; };
  const roleGroups = (a: Phase1Answers) => {
    const cfg = configFor(a.industry);
    return a.departments.map((dept) => {
      const opts = (cfg.roles[dept] ?? [L("موظف", "Staff")]).map((r, i) => ({ key: `${dept}-${i}`, label: r }));
      return { key: dept, label: deptLabel(dept, a), options: opts, preselected: opts.map((o) => o.key) };
    });
  };
  const Q: QDef[] = [
    { topic: 0, bubble: (n) => fill(t("p1_q1"), { name: n }),
      spec: () => ({ kind: "single-chips", options: [...Q1_INDUSTRIES.map((i) => ({ key: i.key, label: i.label, icon: i.icon })), { key: "other", label: L("أخرى", "Other") }] }),
      apply: (a, r) => { if ("values" in r && r.values[0]) { a.industry = r.values[0]; if (r.values[0] === "other" && r.label) a.industryOther = r.label; } } },
    { topic: 0, bubble: () => t("p1_q2"),
      spec: (a) => ({ kind: "multi", options: industryServices(a), preselected: a.services.length ? a.services : industryServices(a).map((o) => o.key), allowOther: true }),
      apply: (a, r) => { if ("values" in r) a.services = r.values; } },
    { topic: 0, bubble: () => t("p1_q3"),
      spec: () => ({ kind: "single-rows", options: [{ key: "individuals", label: L("أفراد وعائلات", "Individuals and families"), icon: "user" }, { key: "companies", label: L("شركات", "Companies"), icon: "building-2" }, { key: "both", label: L("كلاهما", "Both"), icon: "users" }] }),
      apply: (a, r) => { if ("values" in r && r.values[0]) a.customers = r.values[0]; } },
    { topic: 1, bubble: () => t("p1_q4"),
      spec: (a) => ({ kind: "multi", options: CHANNEL_OPTS, preselected: a.channels, allowOther: true }),
      apply: (a, r) => { if ("values" in r) a.channels = r.values; } },
    { topic: 1, bubble: () => t("p1_q5"),
      spec: (a) => ({ kind: "multi", options: LEAD_OPTS, preselected: a.leadSources, allowOther: true }),
      apply: (a, r) => { if ("values" in r) a.leadSources = r.values; } },
    { topic: 2, bubble: () => t("p1_q6"),
      spec: (a) => ({ kind: "multi", options: industryDepts(a), preselected: a.departments.length ? a.departments : industryDepts(a).map((o) => o.key), allowOther: true }),
      apply: (a, r) => { if ("values" in r) a.departments = r.values; } },
    { topic: 2, bubble: () => t("p1_q7"),
      spec: (a) => ({ kind: "roles", groups: roleGroups(a) }),
      apply: (a, r) => { if ("roles" in r) a.roles = r.roles; } },
    { topic: 2, bubble: () => t("p1_q8"),
      spec: (a) => ({ kind: "number", fields: a.departments.map((d) => ({ key: d, label: deptLabel(d, a) })) }),
      apply: (a, r) => { if ("counts" in r) a.headcount = r.counts; } },
    { topic: 3, bubble: () => t("p1_q9"),
      spec: () => ({ kind: "tools", tools: TOOL_OPTS, toolsPre: [], oldData: OLDDATA_OPTS }),
      apply: (a, r) => { if ("tools" in r) { a.tools = r.tools; a.oldData = r.oldData; } } },
  ];

  const scrollDown = () => { requestAnimationFrame(() => { const m = mainRef.current; if (m) m.scrollTop = m.scrollHeight; }); };
  const push = (e: DistOmit<Entry, "id">) => setThread((p) => [...p, { id: mid(), ...e } as Entry]);
  useEffect(() => { scrollDown(); const h = setTimeout(scrollDown, 60); return () => clearTimeout(h); }, [thread.length, phase, step]);

  function ask(i: number) {
    if (i >= Q.length) { finish(); return; }
    const q = Q[i];
    const prevTopic = i > 0 ? Q[i - 1].topic : -1;
    if (q.topic !== prevTopic) push({ kind: "divider", text: lc(PHASE1_TOPICS[q.topic].title) });
    const typingId = mid();
    setThread((p) => [...p, { id: typingId, kind: "typing" }]);
    scrollDown();
    setTimeout(() => {
      setThread((p) => p.filter((e) => e.id !== typingId).concat({ id: mid(), kind: "ai", text: q.bubble(company), qStep: i }));
      scrollDown();
    }, 650);
  }

  function answer(i: number, r: CardResult) {
    Q[i].apply(answers.current, r);
    setStep(i + 1);                 // drops the current card (it renders only while qStep === step)
    push({ kind: "user", text: r.label, qStep: i });
    if (i + 1 < Q.length) setTimeout(() => ask(i + 1), 350);
    else setTimeout(finish, 500);
  }

  // ── edit an answer bubble in place (every bubble, no topic summaries) ──
  function editValueFor(i: number): string[] {
    const a = answers.current;
    switch (Q[i].spec(a).kind) {
      case "single-chips": return i === 0 ? [a.industry] : [];
      case "single-rows": return [a.customers];
      case "multi": return i === 1 ? a.services : i === 3 ? a.channels : i === 4 ? a.leadSources : i === 5 ? a.departments : [];
      default: return [];
    }
  }
  function commitEdit(entryId: string, i: number, r: CardResult) {
    Q[i].apply(answers.current, r);
    // If the industry changed, refresh its dependent answers (services + departments) to the new defaults.
    if (i === 0) {
      const svc = configFor(answers.current.industry).services.map((s) => s.en);
      const dep = configFor(answers.current.industry).departments.map((d) => d.en);
      answers.current.services = svc; answers.current.departments = dep;
      setThread((p) => p.map((e) => e.kind === "user" && e.qStep === 1 ? { ...e, text: svc.map((s) => svcLabel(s, answers.current)).join(", ") } : e.kind === "user" && e.qStep === 5 ? { ...e, text: dep.map((d) => deptLabel(d, answers.current)).join(", ") } : e));
    }
    setThread((p) => p.map((e) => (e.id === entryId ? { ...e, text: r.label } : e)));
    setEditingId(null);
  }
  function onSaveBubble(entryId: string, i: number, r: CardResult) {
    if (i === 0 && "values" in r && r.values[0] && r.values[0] !== answers.current.industry) { setConfirmInd({ entryId, r }); return; }
    commitEdit(entryId, i, r);
  }

  function finish() {
    const typingId = mid();
    setThread((p) => [...p, { id: typingId, kind: "typing" }]); scrollDown();
    setTimeout(() => { setThread((p) => p.filter((e) => e.id !== typingId).concat({ id: mid(), kind: "ai", text: fill(t("p1_final"), { user: firstName }) })); setStep(Q.length); scrollDown(); }, 700);
  }

  function startChat(text?: string) {
    setPhase("chat");
    if (text) { answers.current.industryOther = text; push({ kind: "user", text }); }
    setTimeout(() => ask(0), text ? 400 : 150);   // always start from Q1 (the industry chips), like the concept
  }

  function onComposerSend(txt: string) {
    if (phase === "intro") { startChat(txt); return; }
    if (step >= Q.length) return;
    const kind = Q[step].spec(answers.current).kind;
    if (kind === "roles" || kind === "number" || kind === "tools") return;  // must use the card
    answer(step, { label: txt, values: [txt] });
  }

  async function runBuild() {
    setPhase("loading");
    const totalMs = 7000, t0 = Date.now();
    const timer = setInterval(() => {
      const p = Math.min(100, Math.round(((Date.now() - t0) / totalMs) * 100));
      setBuildPct(p); setLoadLine(Math.min(LOADING_LINES.length - 1, Math.floor((p / 100) * LOADING_LINES.length)));
    }, 100);
    await new Promise((r) => setTimeout(r, totalMs));
    clearInterval(timer);
    await api.impl_finish_phase1(answers.current);
    navigate(`${WORK}/${impl.current_app}/${impl.current_module}`, { replace: true });
  }

  // ── inline Edit (§2 / concept) — one question per topic, in place, Cancel/Save only ──

  const answered = Math.min(step, TOTAL_QUESTIONS);
  const header = (
    <ImplTopBar app={IMPL_PLAN[0]} impl={impl} onPickApp={() => {}} onAskExpert={() => navigate("/help/requests/new?category=expert")}
      phase1Progress={<KnowBar pct={Math.round((answered / TOTAL_QUESTIONS) * 100)} label={fill(t("p1_know_about"), { name: company })} />} />
  );

  if (phase === "loading") return <LoadingScreen header={header} line={lc(LOADING_LINES[loadLine])} pct={buildPct} />;

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {header}

      {/* intro — centred vertically */}
      {phase === "intro" && (
        <div className="grid flex-1 place-items-center px-4">
          <div className="flex w-full flex-col items-center text-center">
            <div className="mb-6 grid h-16 w-16 place-items-center rounded-[20px] bg-gradient-to-br from-[#512195] to-[#FE4E18] shadow-[0_16px_48px_-12px_rgba(254,78,24,.55)]"><SenaiyMark monochrome className="h-8 w-8 text-white" /></div>
            <h1 className="mb-2.5 text-[34px] font-bold leading-[1.2]">{fill(t("p1_start_title"), { name: company, user: firstName })}</h1>
            <p className="mb-7 max-w-[520px] text-base text-muted-foreground">{t("p1_start_sub")}</p>
            <div className="w-full max-w-[680px]"><Composer onSend={onComposerSend} autoFocus placeholder={fill(t("p1_start_ph"), { name: company })} /></div>
            <Button className="mt-[18px] h-12 gap-2 rounded-[14px] px-6 text-[15px]" onClick={() => startChat()}><Sparkles className="h-4 w-4" /> {t("p1_lets_start")}</Button>
            <div className="mt-3 text-[13px] text-muted-foreground/70">{t("p1_or_type")}</div>
          </div>
        </div>
      )}

      {/* chat — the whole area below the header scrolls (scrollbar at the window edge); thread anchored to bottom */}
      {phase === "chat" && (
        <>
          <div ref={mainRef} className="sf-noscroll min-h-0 flex-1 overflow-y-auto scroll-smooth">
            <div className="mx-auto flex min-h-full w-[min(760px,calc(100%-32px))] flex-col justify-end px-1 pb-[132px] pt-8">
              {thread.map((e) => <ThreadRow key={e.id} e={e} step={step} Q={Q} answers={answers}
                onAnswer={answer} editingId={editingId} onEditOpen={setEditingId} onCancelEdit={() => setEditingId(null)}
                editValueFor={editValueFor} onSave={onSaveBubble} />)}
              {step >= Q.length && <div className="my-4 ms-11"><Button className="gap-2 px-8" onClick={runBuild}><Sparkles className="h-4 w-4" /> {t("p1_build_btn")}</Button></div>}
            </div>
          </div>
          {/* fade + fixed composer centred in the column */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[120px] bg-gradient-to-t from-background via-background/90 to-transparent" />
          <div className="absolute inset-x-0 bottom-5 mx-auto w-[min(760px,calc(100%-32px))] px-1">
            <Composer onSend={onComposerSend} placeholder={t("p1_composer_ph")} />
          </div>
        </>
      )}

      {/* Changing the industry asks first, then updates services + departments to match. */}
      <Dialog open={!!confirmInd} onOpenChange={(v) => !v && setConfirmInd(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("p1_change_ind_title")}</DialogTitle>
            <DialogDescription>{t("p1_change_ind_body")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmInd(null)}>{t("p1_edit_cancel")}</Button>
            <Button onClick={() => { if (confirmInd) commitEdit(confirmInd.entryId, 0, confirmInd.r); setConfirmInd(null); }}>{t("p1_change")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** One thread entry. The active question renders its card inline under the AI message; every answer bubble can be
 *  edited in place (a hover pencil swaps it for the question card, preselected). */
function ThreadRow({ e, step, Q, answers, onAnswer, editingId, onEditOpen, onCancelEdit, editValueFor, onSave }: {
  e: Entry; step: number; Q: QDef[]; answers: React.MutableRefObject<Phase1Answers>;
  onAnswer: (i: number, r: CardResult) => void; editingId: string | null; onEditOpen: (id: string) => void;
  onCancelEdit: () => void; editValueFor: (i: number) => string[]; onSave: (entryId: string, i: number, r: CardResult) => void;
}) {
  const { t } = useApp();
  if (e.kind === "typing") return (
    <div className="my-3.5 flex gap-3"><AiAv /><div className="flex gap-1 py-2.5">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-[implBlink_1s_infinite] rounded-full bg-muted-foreground" style={{ animationDelay: `${i * 0.15}s` }} />)}</div></div>
  );
  if (e.kind === "divider") return <div className="my-6 mb-2 flex items-center gap-3 text-[12px] font-medium uppercase tracking-wider text-muted-foreground/60"><span className="h-px flex-1 bg-border" />{e.text}<span className="h-px flex-1 bg-border" /></div>;
  if (e.kind === "user") {
    const i = e.qStep;
    if (editingId === e.id && i != null) {
      // the bubble becomes the question card, preselected with the current answer
      return <div className="my-3.5 ms-auto w-[min(520px,85%)]"><QuestionCard spec={Q[i].spec(answers.current)} edit editValue={editValueFor(i)} saveLabel={t("p1_edit_save")} onCancel={onCancelEdit} onDone={(r) => onSave(e.id, i, r)} /></div>;
    }
    return (
      <div className="group my-3.5 flex items-center justify-end gap-2">
        {i != null && (
          <button onClick={() => onEditOpen(e.id)} aria-label={t("p1_edit_answer")}
            className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] border border-border bg-card/70 text-muted-foreground opacity-0 backdrop-blur transition hover:text-foreground focus:opacity-100 focus-visible:opacity-100 group-hover:opacity-100">
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
        <div className="max-w-[70%] rounded-[18px_18px_6px_18px] border border-primary/25 bg-primary/30 px-4 py-2.5 text-[15px]">{e.text}</div>
      </div>
    );
  }
  // ai message, with its inline card while it is the active question
  return (
    <div className="my-3.5 flex gap-3">
      <AiAv />
      <div className="min-w-0 flex-1">
        <div className="pt-1 text-[15px]">{e.text}</div>
        {e.qStep === step && <div className="mt-3"><QuestionCard spec={Q[e.qStep].spec(answers.current)} onDone={(r) => onAnswer(e.qStep!, r)} /></div>}
      </div>
    </div>
  );
}

function AiAv() { return <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-card"><SenaiyMark className="h-5 w-5" /></span>; }

/** §2 — one continuous progress bar in the header. */
function KnowBar({ pct, label }: { pct: number; label: string }) {
  return (
    <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
      <span className="hidden whitespace-nowrap lg:inline">{label}</span>
      <span className="h-1.5 w-[220px] overflow-hidden rounded-full bg-foreground/10"><span className="block h-full rounded-full bg-gradient-to-r from-[#512195] to-[#FE4E18] transition-[width] duration-500" style={{ width: `${pct}%` }} /></span>
      <span className="min-w-[36px] font-semibold text-foreground">{pct}%</span>
    </div>
  );
}

/** I15 §1 — the two-column loading screen (Senaiy full body + a vertical app list with states). */
function LoadingScreen({ header, line, pct }: { header: React.ReactNode; line: string; pct: number }) {
  const { t, language } = useApp();
  const loc = (l: Loc) => fmtLoc(l, language);
  const total = IMPL_PLAN.reduce((s, a) => s + a.steps.length, 0);
  let acc = 0, ci = IMPL_PLAN.length - 1;
  for (let i = 0; i < IMPL_PLAN.length; i++) { acc += IMPL_PLAN[i].steps.length; if ((pct / 100) * total < acc) { ci = i; break; } }
  const win = windowed(IMPL_PLAN, ci);
  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 grid h-[min(640px,calc(100%-40px))] w-[min(1080px,calc(100%-48px))] -translate-x-1/2 -translate-y-1/2 grid-cols-[380px_1fr] items-center gap-14">
          <LoadHero glow="violet" src={senaiyThinking} />
          <div className="min-w-0">
            <h1 className="mb-2 text-[38px] font-bold leading-[1.15]">{t("p1_setting_up")}</h1>
            <p className="mb-6 min-h-[26px] text-[17px] text-muted-foreground transition-opacity">{line}</p>
            <div className="h-2.5 overflow-hidden rounded-full bg-foreground/10"><span className="block h-full rounded-full bg-gradient-to-r from-[#512195] via-[#FE4E18] to-[#25D0FE] transition-[width] duration-200" style={{ width: `${pct}%` }} /></div>
            <div className="mb-[22px] mt-2 flex justify-between text-[13px] text-muted-foreground">
              <span>{pct >= 100 ? t("iw_all_set_up") : fill(t("iw_app_n_of_m"), { n: ci + 1, m: IMPL_PLAN.length })}</span>
              <b className="text-foreground">{pct}%</b>
            </div>
            <div className="flex flex-col gap-2">
              {win.map(({ a, i, more }) => more != null
                ? <div key="more" className="flex h-[58px] items-center rounded-[14px] border border-border bg-foreground/[0.04] px-4 text-[13px] text-muted-foreground">{fill(t("iw_more_count"), { n: more })}</div>
                : <AppLoadRow key={a.key} a={a} state={pct >= 100 || i < ci ? "done" : i === ci ? "cur" : "wait"} job={loc(appJob(a.key))} loc={loc} />)}
            </div>
            <div className="mt-4 text-[13px] text-muted-foreground/70">{t("p1_setting_up_sub")}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AppLoadRow({ a, state, job, loc }: { a: typeof IMPL_PLAN[number]; state: "wait" | "cur" | "done"; job: string; loc: (l: Loc) => string }) {
  const { t } = useApp();
  return (
    <div className={cn("flex h-[58px] items-center gap-3.5 rounded-[14px] border px-4 transition-all",
      state === "cur" ? "translate-x-1.5 border-primary/45 bg-primary/[0.09]" : "border-border bg-foreground/[0.04]")}>
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-[10px] transition-all", state === "wait" && "opacity-50 grayscale")}>{appLogo(a.logo_key) && <img src={appLogo(a.logo_key)} alt="" className="h-[22px] w-[22px] object-contain" />}</span>
      <div className="min-w-0">
        <div className={cn("truncate text-[15px] font-semibold", state === "wait" ? "text-muted-foreground" : "text-foreground")}>{loc(a.name)}</div>
        <div className={cn("truncate text-xs", state === "cur" ? "text-primary" : "text-muted-foreground/60")}>{state === "done" ? t("iw_ready") : state === "cur" ? job : t("iw_waiting")}</div>
      </div>
      <span className={cn("ms-auto grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full border", state === "done" ? "border-success bg-success text-white" : state === "cur" ? "animate-spin border-2 border-primary/25 border-t-primary" : "border-foreground/20")}>
        {state === "done" && <Check className="h-3.5 w-3.5" />}
      </span>
    </div>
  );
}

/** Senaiy full-body hero on a pulsing glow with 3 orbiting sparkles (violet or teal). */
function LoadHero({ src, glow }: { src: string; glow: "violet" | "teal" }) {
  const c = glow === "teal" ? "rgba(17,191,157,.8)" : "rgba(81,33,149,.8)";
  return (
    <div className="relative grid h-full min-h-0 place-items-center">
      <div className="absolute h-[440px] w-[440px] animate-[implPulse_2.8s_ease-in-out_infinite] rounded-full" style={{ background: `radial-gradient(circle, ${c}, transparent 66%)` }} />
      <div className="absolute h-[380px] w-[380px] animate-[implSpin2_10s_linear_infinite]">
        <span className="absolute left-1/2 top-0 h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_18px_5px_rgba(37,208,254,.8)]" />
        <span className="absolute bottom-[14%] left-[4%] h-2.5 w-2.5 rounded-full bg-[#FE4E18] shadow-[0_0_18px_5px_rgba(254,78,24,.8)]" />
        <span className="absolute bottom-[14%] right-[4%] h-2.5 w-2.5 rounded-full bg-[#11BF9D] shadow-[0_0_18px_5px_rgba(17,191,157,.8)]" />
      </div>
      <img src={src} alt="" className="relative z-[2] h-full max-h-[600px] animate-[implFloat2_4.5s_ease-in-out_infinite] object-contain drop-shadow-[0_30px_50px_rgba(0,0,0,.55)]" />
    </div>
  );
}

/** Window the app list to current ±(2 before, 3 after) + "+N more" (concept §1). */
function windowed<T>(list: T[], ci: number): ({ a: T; i: number; more?: undefined } | { a?: undefined; i?: undefined; more: number })[] {
  if (list.length <= 6) return list.map((a, i) => ({ a, i }));
  const start = Math.max(0, Math.min(ci - 2, list.length - 6));
  const slice = list.slice(start, start + 6).map((a, k) => ({ a, i: start + k }));
  const rest = list.length - (start + 6);
  return rest > 0 ? [...slice, { more: rest }] : slice;
}

const APP_JOBS: Record<string, Loc> = {
  "sayr-studio": { ar: "الأقسام والأدوار ومسارات العمل", en: "Departments, roles and workflows" },
  crm: { ar: "العملاء والفرص والصفقات", en: "Customers, leads and deals" },
  tickets: { ar: "الطلبات والأولويات", en: "Requests and priorities" },
  services: { ar: "كتالوج خدماتك", en: "Your service catalogue" },
  omni: { ar: "واتساب وإنستغرام والبريد", en: "WhatsApp, Instagram and email" },
};
const appJob = (k: string): Loc => APP_JOBS[k] ?? { ar: "الإعداد", en: "Setup" };
