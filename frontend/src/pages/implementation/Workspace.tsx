import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, cn, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@solvfast/ui";
import { ChevronLeft, ChevronRight, Check, Upload, Plug, Database, Undo2, X, Download, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import senaiyThumbsUp from "@/assets/senaiy/senaiy-thumbs-up.png";
import { celebrate } from "@/lib/onboarding/confetti";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useApi } from "@/hooks/useApi";
import { loc as fmtLoc } from "@/lib/format";
import { appLogo } from "@/lib/logos";
import * as api from "@/services/api";
import { IMPL_PLAN, planApp, planStep, planSequence, isGroup, type AppDef, type ModuleStep } from "@/lib/implementation/plan";
import type { Loc, ImplState } from "@/data/types";
import { moduleStatus, sidebarPrimaryStep, appStatus, appProgress } from "./workspace/util";
import { getImplReturn } from "@/lib/implementation/returnTo";
import ImplTopBar from "./workspace/ImplTopBar";
import ChatPanel, { type ChatMsg } from "./workspace/ChatPanel";
import AppSidebar from "./workspace/AppSidebar";
import ModuleView from "./workspace/ModuleView";
import FieldLibrary from "./workspace/FieldLibrary";
import ConfigPage from "./workspace/ConfigPage";
import ConnectorsPage from "./workspace/ConnectorsPage";
import ChannelsPage from "./workspace/ChannelsPage";
import MappingCard, { parseDelimited, type Parsed, type ImportResult } from "./workspace/UploadMapping";
import { HelpRequestFlow, type HelpRequestPrefill, type HelpRequestResult } from "@/components/implementation/HelpRequestFlow";
import Phase1 from "./Phase1";
import ConnectSequence, { systemsLabel } from "@/components/implementation/ConnectSequence";
import { draftSpecFor, isDataModule } from "@/lib/implementation/drafts";
import { fill } from "@/lib/interpolate";
import { presenterShortcutsOn, PRESENTER_EVENT } from "@/lib/presenter";
import { downloadModuleTemplate } from "@/lib/implementation/template";
import { useChatWidth, ChatDivider } from "@/components/ChatResizer";

const WORK = "/system/apps/senaiy-implementation/work";
let MID = 0;
const mid = () => `m${++MID}`;

export default function ImplWorkspace() {
  const { app: appParam, module: moduleParam } = useParams();
  const navigate = useNavigate();
  const { t, language } = useApp();
  const { user } = useAuth();
  const loc = (l: Loc) => fmtLoc(l, language);

  const impl = useApi(["get_impl_state"], api.get_impl_state).data;
  const site = useApi(["get_my_site"], api.get_my_site).data;
  const requests = useApi(["list_requests"], api.list_requests).data?.requests ?? [];

  // ── viewing (URL) vs the active module (store) ──────────────────────────
  const viewApp = planApp(appParam);
  const viewStep = planStep(appParam, moduleParam);
  const sidebarKeyValid = !!viewApp && !!moduleParam && viewApp.sidebar.some((n) => isGroup(n) ? n.items.some((i) => i.key === moduleParam) : n.key === moduleParam);

  useEffect(() => {
    if (!impl) return;
    if (!viewApp || (!viewStep && !sidebarKeyValid)) navigate(`${WORK}/${impl.current_app}/${impl.current_module}`, { replace: true });
  }, [impl, viewApp, viewStep, sidebarKeyValid, navigate]);

  const [collapsed, setCollapsed] = useState(false);
  const [testMode, setTestMode] = useState(false);               // I12 §7 — the preview runs on a throwaway copy
  const testSnapshot = useRef<{ records: Record<string, import("@/data/types").ImplRecord[]>; items: import("@/data/types").ImplPaidItem[] } | null>(null);
  const [delConfirm, setDelConfirm] = useState<{ id: string; label: string } | null>(null);  // I12 §5.1
  const [composerChip, setComposerChip] = useState<string | null>(null);
  const [pulse, setPulse] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const fileInputModule = useRef<{ app: AppDef; step: ModuleStep } | null>(null);
  const [help, setHelp] = useState<HelpRequestPrefill | null>(null);  // the unified New-request stepper (I12)
  const replyTimers = useRef<ReturnType<typeof setTimeout>[]>([]);         // prototype team-reply timers (cleared on unmount)
  useEffect(() => () => { replyTimers.current.forEach(clearTimeout); }, []);
  const { width: chatWidth, setWidth: setChatWidth, reset: resetChatWidth } = useChatWidth("sewar:impl_chat");  // B11 §4
  const implItems = useApi(["get_impl_items"], api.get_impl_items).data;
  const leadRef = useRef<string | null>(null);  // a line to show just before the next module's intro
  const planMsgId = useRef<string | null>(null); // the plan card, so acting on-screen can mark it "Started"
  // ── I8 presenter shortcuts ──
  const [presenterOn, setPresenterOn] = useState(presenterShortcutsOn());
  const [shortcutMenu, setShortcutMenu] = useState<"conn" | "data" | null>(null);
  const [backTo, setBackTo] = useState<{ app: string; module: string; label: string } | null>(null);
  const [connDemo, setConnDemo] = useState<{ kind: "pulse"; nonce: number } | null>(null);
  const [bringPulse, setBringPulse] = useState(false);
  const pendingShortcut = useRef<{ target: string; kind: "conn_show" | "data_show" | "data_upload" } | null>(null);
  const introMsgId = useRef<string | null>(null);// the current intro, so its quick-reply chips can disappear
  const backInMsgId = useRef<string | null>(null);// the single "You're back in…" line (I12 §1 — replaced, never stacked)
  const cameFromPhase1 = useRef(false);          // I12 §3.5 — show the handover line on the first phase-2 module
  const appSummaryShown = useRef(new Set<string>());  // I13 §7.4 — apps whose "set up" card was already posted
  const groupRef = useRef<{ id: string; count: number; key: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const prevChatKey = useRef<string | null>(null);
  const pendingRename = useRef<string | null>(null); // a target name awaiting its new name (the "rename" flow)

  const push = useCallback((m: Omit<ChatMsg, "id">) => setMessages((p) => [...p, { id: mid(), ...m }]), []);
  const agent = useCallback((text: string, extra?: Partial<ChatMsg>) => push({ role: "agent", text, ...extra }), [push]);
  const client = useCallback((text: string) => push({ role: "client", text }), [push]);
  const markUsed = useCallback((id: string, text: string) => setMessages((p) => p.map((m) => m.id === id ? { ...m, used: true, usedText: text, buttons: undefined, chips: undefined } : m)), []);

  // Which module the chat is about.
  const previewStatus = impl && viewApp && viewStep ? moduleStatus(impl, viewApp.key, viewStep.key) : "not_started";
  const chatApp = previewStatus === "not_started" && impl ? planApp(impl.current_app)! : viewApp;
  const chatStep = previewStatus === "not_started" && impl ? planStep(impl.current_app, impl.current_module)! : viewStep;

  const records = useApi(
    ["impl_records", viewApp?.key, viewStep?.key],
    () => (viewApp && viewStep ? api.impl_records(viewApp.key, viewStep.key) : Promise.resolve({ rows: [] })),
  ).data?.rows ?? [];

  // ── build the chat for the chat-module (appends, keeping history as I5 §5) ─
  const chatKey = chatApp && chatStep ? `${chatApp.key}:${chatStep.key}` : "";
  const introFor = useCallback((app: AppDef, step: ModuleStep, dataModule: boolean): ChatMsg => {
    const text = `${loc(step.intro)}\n\n${t("iw_where_used")}: ${loc(step.used)}\n\n${loc(step.ask)}`;
    const introId = mid();
    const consume = () => setMessages((p) => p.map((m) => m.id === introId ? { ...m, chips: undefined } : m));
    const chips: NonNullable<ChatMsg["chips"]> = [
      { id: "example", label: t("iw_chip_example"), onClick: () => { consume(); agent(step.example ? loc(step.example) : loc(step.intro)); } },
      { id: "setup", label: t("iw_chip_setup"), onClick: () => { consume(); void setupForMe(app, step); } },
      { id: "screen", label: t("iw_chip_screen"), onClick: () => { consume(); pulseCreate(); agent(t("iw_point_button")); } },
    ];
    if (dataModule) chips.push({ id: "upload", label: t("i7_bring_old_data"), onClick: () => { consume(); showBringCard(app, step); } });
    chips.push({ id: "skip", label: t("iw_chip_skip"), onClick: () => { consume(); void skipModule(app, step); } });
    return { id: introId, role: "agent", text, chips };
  }, [language, t]);  // eslint-disable-line react-hooks/exhaustive-deps

  // I13 §5.1/§7.3 — "Here's your X. Because {reason}, I {prepared}." + bullets + Looks good / Change something.
  function confirmIntro(app: AppDef, step: ModuleStep): ChatMsg {
    const introId = mid();
    const spec = impl!.phase1_answers ? draftSpecFor(app.key, step.key, impl!.phase1_answers) : undefined;
    const text = spec
      ? fill(t("iw_heres_because"), { label: loc(step.label), reason: loc(spec.reason), prepared: loc(spec.prepared) })
          + (spec.bullets?.length ? "\n" + spec.bullets.map((b) => `• ${loc(b)}`).join("\n") : "")
      : `${t("iw_heres_your").replace("{label}", loc(step.label))}\n\n${loc(step.intro)}`;
    return { id: introId, role: "agent", text,
      buttons: [
        { id: "good", label: t("iw_looks_good"), onClick: () => { markUsed(introId, t("iw_looks_good")); void doneModule(app, step); } },
        { id: "change", label: t("iw_change_something"), variant: "secondary", onClick: () => { markUsed(introId, t("iw_change_something")); agent(t("iw_change_prompt")); } },
      ] };
  }

  const creditMsg = useCallback((): ChatMsg => ({ id: mid(), role: "agent", text: t("iw_credit_low_chat"), buttons: [{ id: "topup", label: t("iw_topup"), variant: "secondary", onClick: () => navigate("/billing/coins") }] }), [t, navigate]);

  // The expert's replies for this module (I5 §4) — resolved requests show in the thread.
  const expertRepliesFor = useCallback((app: AppDef, step: ModuleStep): ChatMsg[] => {
    const ids = impl?.expert_requests?.[`${app.key}:${step.key}`] ?? [];
    return ids
      .map((id) => requests.find((r) => r.id === id))
      .filter((r): r is NonNullable<typeof r> => !!r && r.status === "resolved")
      .map((r) => ({ id: mid(), role: "agent" as const, text: t("iw_expert_replied").replace("{id}", r.id), buttons: [{ id: "open", label: t("iw_view_request"), variant: "secondary" as const, onClick: () => navigate(`/help/requests/${r.id}`) }] }));
  }, [impl?.expert_requests, requests, t, navigate]);

  useEffect(() => {
    if (!impl || !chatApp || !chatStep) return;
    const moduleChanged = prevChatKey.current !== chatKey;
    const firstMount = prevChatKey.current === null;
    prevChatKey.current = chatKey;
    const status = moduleStatus(impl, chatApp.key, chatStep.key);
    const firstEver = !impl.plan_seen && chatApp.key === IMPL_PLAN[0].key && chatStep.key === IMPL_PLAN[0].steps[0].key;
    // I12 §4.3 — systems named in phase 1 that aren't already connected/live (so the sequence doesn't re-ask).
    const connectedKeys = new Set((implItems?.items ?? []).filter((it) => it.status === "connected" || it.status === "live").map((it) => it.provider_key));
    const pendingSystems = (impl.phase1_systems ?? []).filter((k) => !connectedKeys.has(k));
    const add: ChatMsg[] = [];
    if (moduleChanged) {
      // I12 §3.5 — Senaiy's handover line on the first module opened straight after phase 1.
      if (cameFromPhase1.current) { cameFromPhase1.current = false; add.push({ id: mid(), role: "agent", text: `${t("p1_ready_title")} ${t("p1_ready_sub")}` }); }
      const lead = leadRef.current; leadRef.current = null;
      if (lead) add.push({ id: mid(), role: "agent", text: lead });
      if (!firstMount) add.push({ id: mid(), role: "divider", text: loc(chatStep.label) });
      if (impl.credit_pct <= 20 && impl.credit_pct > 0 && !impl.low_credit_warned) { add.push(creditMsg()); void api.impl_warn_credit(); }
      add.push(...expertRepliesFor(chatApp, chatStep));
    }
    if (firstEver) {
      if (moduleChanged) { const pc = planCard(); planMsgId.current = pc.id; add.push(pc); }
    } else if (status === "done" || status === "skipped") {
      // I12 §1 — revisiting a module REPLACES the "You're back in…" line; it never stacks a new one.
      const backText = t("iw_back_in").replace("{label}", loc(chatStep.label));
      if (backInMsgId.current) { const bid = backInMsgId.current; setMessages((p) => p.map((m) => m.id === bid ? { ...m, text: backText } : m)); }
      else { const bid = mid(); backInMsgId.current = bid; add.push({ id: bid, role: "agent", text: backText }); }
    } else if (chatStep.key === "connectors" && pendingSystems.length > 0) {
      // I12 §4.3 — the Connectors module connects each system the client named (that isn't already connected),
      // one secure card after another.
      add.push({ id: mid(), role: "agent", text: fill(t("cs_intro"), { systems: systemsLabel(pendingSystems, language) }) });
      add.push({ id: mid(), role: "agent", renderRich: () => <ConnectSequence systems={pendingSystems} /> });
    } else if (isDataModule(chatApp.key, chatStep.key)) {
      // I13 §7.2 — a DATA module: explain it, and offer Bring in old data / Add on screen / Skip.
      const introId = mid(); introMsgId.current = introId;
      const consume = () => setMessages((p) => p.map((m) => m.id === introId ? { ...m, chips: undefined } : m));
      const hasOld = (impl.phase1_answers?.oldData ?? []).some((x) => x !== "none");
      const chips: NonNullable<ChatMsg["chips"]> = [];
      if (hasOld || chatStep.data_module) chips.push({ id: "bring", label: t("iw_data_bring"), onClick: () => { consume(); showBringCard(chatApp!, chatStep!); } });
      chips.push({ id: "add", label: t("iw_data_add"), onClick: () => { consume(); pulseCreate(); agent(t("iw_point_button")); } });
      chips.push({ id: "skip", label: t("iw_skip_now"), onClick: () => { consume(); void skipModule(chatApp!, chatStep!); } });
      add.push({ id: introId, role: "agent", text: fill(t("iw_data_intro"), { label: loc(chatStep.label) }), chips });
    } else {
      // I15 §4 — EVERY setup module opens with "Here's your X" (naming the source answer) + Looks good / Change
      // something. No old "example / set up for me / do it on the screen" chips anywhere.
      const c = confirmIntro(chatApp, chatStep); introMsgId.current = c.id; add.push(c);
    }
    if (add.length) setMessages((p) => [...p, ...add]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatKey, impl?.plan_seen]);

  // In-session credit drop (arrival is handled in the rebuild effect).
  useEffect(() => {
    if (!impl || chatKey === "") return;
    if (impl.credit_pct <= 20 && impl.credit_pct > 0 && !impl.low_credit_warned) { setMessages((p) => [...p, creditMsg()]); void api.impl_warn_credit(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [impl?.credit_pct]);

  // I8 — the "Presenter shortcuts" control can be toggled from Prototype controls.
  useEffect(() => {
    const sync = () => setPresenterOn(presenterShortcutsOn());
    window.addEventListener(PRESENTER_EVENT, sync);
    return () => window.removeEventListener(PRESENTER_EVENT, sync);
  }, []);

  // I8 — Alt+1 (connections) / Alt+2 (old data).
  useEffect(() => {
    if (!presenterOn) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "1") { e.preventDefault(); shortcutConn(); }
      if (e.key === "2") { e.preventDefault(); shortcutData("show"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presenterOn]);

  // I8 — once a shortcut has navigated to its target module, run the queued action (post message, pulse, pay, upload).
  useEffect(() => {
    const p = pendingShortcut.current;
    if (p && chatKey === p.target) { pendingShortcut.current = null; runShortcut(p.kind); }
    // Drop a one-shot connectors demo once we leave Connectors, so it never re-fires on a later visit.
    if (chatKey !== "sayr-studio:connectors") setConnDemo((d) => (d ? null : d));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatKey]);

  // I12 §3.1 — the first time a client opens Implementation, run phase 1 (get-to-know-you). The demo seeds it done.
  if (impl && !impl.phase1_done) { cameFromPhase1.current = true; return <Phase1 impl={impl} />; }

  // I12 §5.4 — after the last module, the whole system is ready: a full-width summary + Open my workspace.
  if (impl && impl.phase1_done && IMPL_PLAN.every((a) => appStatus(impl, a) === "done")) {
    return <ImplDone impl={impl} firstName={(user?.name || "").split(" ")[0]} onOpen={() => navigate(getImplReturn())} />;
  }

  if (!impl || !viewApp || !chatApp || !chatStep || (!viewStep && !sidebarKeyValid)) return null;

  // ── rich cards ──────────────────────────────────────────────────────────
  function planCard(): ChatMsg {
    const id = mid();
    return {
      id, role: "agent", text: t("iw_plan_title"),
      renderRich: () => (
        <div className="space-y-2 rounded-xl border border-border bg-card p-3">
          {IMPL_PLAN.map((a) => (
            <div key={a.key} className="flex items-center gap-2.5 text-sm">
              {appLogo(a.logo_key) && <img src={appLogo(a.logo_key)} alt="" className="h-6 w-6 rounded object-contain" />}
              <span className="flex-1 truncate">{loc(a.name)}</span>
              <span className="text-xs text-muted-foreground">{t("iw_plan_modules").replace("{n}", String(a.steps.length))}</span>
            </div>
          ))}
          <p className="pt-1 text-xs text-muted-foreground">{t("iw_plan_total")}</p>
          <PlanDataQuestion t={t}
            onSpreadsheets={() => { void api.impl_set_old_data("spreadsheets"); agent(t("i7_data_q_ss_ack")); }}
            onSystem={() => { void api.impl_set_old_data("system"); setHelp({ type: "move_data", typeLocked: true, message: t("thf_msg_data_plain") }); }}
            onFresh={() => { void api.impl_set_old_data("fresh"); }} />
        </div>
      ),
      buttons: [{ id: "start", label: t("iw_lets_start"), onClick: async () => { await api.impl_see_plan(); markUsed(id, t("iw_started_done")); } }],
    };
  }

  // ── actions ──────────────────────────────────────────────────────────────
  function pulseCreate() { setPulse(true); setTimeout(() => setPulse(false), 2000); }

  // ── I8 presenter shortcuts ──
  type ShortcutKind = "conn_show" | "data_show" | "data_upload";
  /** A synthesized "contacts_old_system.xlsx": 12,000 rows, 34 with a missing email (I8 §2.2). */
  function sampleContacts(): Parsed {
    const columns = ["Full Name", "Email", "Phone"];
    const rows = Array.from({ length: 12000 }, (_, i) => ({ "Full Name": `Contact ${i + 1}`, Email: i < 34 ? "" : `contact${i + 1}@example.com`, Phone: `+96650${String(1000000 + i).slice(-7)}` }));
    return { columns, rows, isCsv: true };
  }
  function runShortcut(kind: ShortcutKind) {
    if (kind === "conn_show") { agent(t("i8_conn_intro")); setConnDemo({ kind: "pulse", nonce: Date.now() }); }
    else if (kind === "data_show") { agent(t("i8_data_intro")); setBringPulse(true); setTimeout(() => setBringPulse(false), 2000); }
    else if (kind === "data_upload") { client("contacts_old_system.xlsx"); showMapping({ app: planApp("crm")!, step: planStep("crm", "contacts")! }, sampleContacts()); }
  }
  /** I15 §5.5 — "Connect a system that isn't listed": a small chat card (system name + API docs → Send). */
  function postNotListed() {
    const id = mid();
    const done = () => { setMessages((p) => p.map((m) => m.id === id ? { ...m, renderRich: undefined, text: t("cn_building") } : m)); };
    setMessages((p) => [...p, { id, role: "agent", renderRich: () => <NotListedCard t={t} onSend={done} /> }]);
  }
  /** Record where the presenter was, jump to `target`, and queue `kind` to run on arrival (or now if already there). */
  function jumpShortcut(target: string, kind: ShortcutKind) {
    setShortcutMenu(null);
    if (viewStep) setBackTo({ app: viewApp!.key, module: viewStep.key, label: loc(viewStep.label) });
    const [a, m] = target.split(":");
    if (chatKey === target) { runShortcut(kind); return; }
    pendingShortcut.current = { target, kind };
    navigate(`${WORK}/${a}/${m}`);
  }
  const shortcutConn = () => jumpShortcut("sayr-studio:connectors", "conn_show");
  const shortcutData = (which: "show" | "upload") => jumpShortcut("crm:contacts", which === "show" ? "data_show" : "data_upload");

  async function setupForMe(app: AppDef, step: ModuleStep) {
    const drafts = (step.draft ?? []).map((d) => ({ name: loc(d), description: "", ...(step.fields.find((f) => f.key === "fields_count") ? { fields_count: String(3 + Math.floor(Math.random() * 6)) } : {}) }));
    if (drafts.length === 0) { agent(t("iw_point_button")); pulseCreate(); return; }
    await api.impl_setup_for_me(app.key, step.key, drafts);
    const cardId = mid();
    setMessages((p) => [...p, {
      id: cardId, role: "agent", text: t("iw_setup_made"),
      renderRich: () => (
        <ul className="list-inside list-disc rounded-xl border border-border bg-card p-3 text-sm">
          {(step.draft ?? []).map((d, i) => <li key={i}>{loc(d)}</li>)}
        </ul>
      ),
      buttons: [{ id: "keep", label: t("iw_keep_all"), onClick: async () => { await api.impl_keep_drafts(app.key, step.key); markUsed(cardId, t("iw_kept_all").replace("{n}", String(drafts.length))); } }],
    }]);
    agent(t("iw_open_any"));
  }

  function pickFile(app: AppDef, step: ModuleStep) {
    fileInputModule.current = { app, step };
    const el = document.getElementById("iw-hidden-file") as HTMLInputElement | null;
    el?.click();
  }

  /** Every New-request submit (I12) confirms in the chat. A New connection also gets the team's 10s hours reply,
   *  whose "Book our team" reopens the same request at the Team-hours step. */
  function handleHelpResult(r: HelpRequestResult) {
    setHelp(null);
    if (r.kind === "booked") { agent(fill(t("thf_booked"), { date: r.date ?? "", tz: t("thf_tz"), n: r.left ?? 0 })); return; }
    // sent (Question or New connection)
    push({ role: "agent", text: fill(r.newConnection ? t("i7_rs_sent") : t("hr_sent"), { id: r.id }), buttons: [{ id: "open", label: t("iw_view_request"), variant: "secondary", onClick: () => navigate(`/help/requests/${r.id}`) }] });
    if (r.newConnection) {
      const timer = setTimeout(async () => {
        await api.pc_connection_estimate(r.id, 5);
        push({
          role: "agent", text: fill(t("i7_rs_reply"), { name: r.name ?? "", h: 5 }),
          buttons: [{ id: "book", label: t("i7_book_team"), onClick: () => setHelp({ type: "connect_system", typeLocked: true, requestId: r.id, detail: r.name, reopen: true, message: fill(t("thf_msg_connect"), { name: r.name ?? "" }) }) }],
        });
      }, 10000);
      replyTimers.current.push(timer);
    }
  }

  /** "Move data" prefill for a data module (I12). */
  function dataHelpPrefill(app: AppDef, step: ModuleStep): HelpRequestPrefill {
    return { type: "move_data", typeLocked: true, detail: loc(step.label), moduleKey: `${app.key}:${step.key}`, message: fill(t("thf_msg_data"), { module: loc(step.label) }) };
  }

  /** I9b — "Bring in old data" first posts a card with Download template + Upload a file, before the picker. */
  function showBringCard(app: AppDef, step: ModuleStep) {
    const id = mid();
    setMessages((p) => [...p, { id, role: "agent", renderRich: () => (
      <div className="rounded-xl border border-border bg-card p-3">
        <div className="text-sm font-semibold">{fill(t("i9t_bring_title"), { module: loc(step.label) })}</div>
        <p className="mt-0.5 text-xs text-muted-foreground">{t("i9t_bring_line")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => void downloadModuleTemplate(step, language)}><Download className="h-4 w-4" /> {t("i9t_download_template")}</Button>
          <Button size="sm" onClick={() => pickFile(app, step)}><Upload className="h-4 w-4" /> {t("i9t_upload_file")}</Button>
        </div>
      </div>
    ) }]);
  }

  /** Post the mapping card for an already-parsed file (I10 §2.3) — "Bring them in" moves the data on publish, free. */
  function showMapping(target: { app: AppDef; step: ModuleStep }, parsed: Parsed) {
    const cardId = mid();
    const markDone = () => setMessages((p) => p.map((m) => m.id === cardId ? { ...m, renderRich: () => renderCard(true) } : m));
    const importName = (): Loc => ({ ar: `${target.step.label.ar} · استيراد`, en: `${target.step.label.en} import` });
    const renderCard = (done: boolean) => (
      <MappingCard fields={target.step.fields} parsed={parsed} t={t} loc={loc} done={done}
        moduleName={loc(target.step.label)} onDownloadTemplate={() => void downloadModuleTemplate(target.step, language)}
        onCancel={() => setMessages((p) => p.filter((m) => m.id !== cardId))}
        onBringIn={async (res) => {
          markDone();
          await api.impl_add_data_import({ app: target.app.key, module: target.step.key, name: importName(), rows: res.rows.length, sample: res.rows.slice(0, 50) });
          push({ role: "agent", text: fill(t("i7_imported_saved_msg"), { n: res.rows.length.toLocaleString() }) });
        }} />
    );
    setMessages((p) => [...p, { id: cardId, role: "agent", renderRich: () => renderCard(false) }]);
  }

  async function onAttachFile(file: File) {
    const target = fileInputModule.current ?? { app: chatApp!, step: chatStep! };
    fileInputModule.current = null;
    if (!target.step.data_module) { agent(t("iw_fallback")); return; }
    client(file.name);
    // CSV parses for real; XLSX/XLS is mock-parsed into sample rows (I9 §3.1 — Excel works in the prototype).
    const parsed: Parsed = /\.csv$/i.test(file.name)
      ? { ...parseDelimited(await file.text()), isCsv: true }
      : mockImportRows(target.step, 487);
    showMapping(target, parsed);
  }

  async function skipModule(app: AppDef, step: ModuleStep) {
    await api.impl_mark_skipped(app.key, step.key);
    leadRef.current = t("iw_skipped_msg");
    await advanceAfter(app, step);
  }

  // I12 §7 — Test mode: snapshot all records + connection/data items so anything tried is thrown away on exit.
  function enterTest() {
    testSnapshot.current = structuredClone({ records: impl!.records, items: impl!.items });
    setTestMode(true);
  }
  async function exitTest() {
    if (testSnapshot.current) await api.impl_restore_snapshot(testSnapshot.current);
    testSnapshot.current = null;
    setTestMode(false);
    push({ role: "agent", text: t("iw_test_ended") });
  }

  // I12 §5.2 — Save & next: Drafts in this module become real records, the module is saved, then we move on.
  async function doneModule(app: AppDef, step: ModuleStep) {
    const n = (await api.impl_records(app.key, step.key)).rows.length;
    await api.impl_save_module(app.key, step.key);
    toast.success(t("iw_saved_to_app"), { id: "impl-toast" });  // I13 §7.4 — one toast at a time (replaces the prior)
    leadRef.current = n > 0 ? t("iw_mod_done_sum").replace("{label}", loc(step.label)).replace("{n}", String(n)) : t("iw_mod_done_empty").replace("{label}", loc(step.label));
    await advanceAfter(app, step);
  }

  async function advanceAfter(app: AppDef, step: ModuleStep) {
    const next = await api.get_impl_state();
    const allDone = next.current_app === IMPL_PLAN[IMPL_PLAN.length - 1].key &&
      IMPL_PLAN.flatMap((a) => a.steps.map((s) => `${a.key}:${s.key}`)).every((k) => next.done.includes(k) || next.skipped.includes(k));
    const flushLead = () => { if (leadRef.current) { agent(leadRef.current); leadRef.current = null; } };
    if (allDone) { flushLead(); postFinal(next.skipped); return; }
    if (next.current_app !== app.key) { flushLead(); postAppSummary(app, next, () => navigate(`${WORK}/${next.current_app}/${next.current_module}`)); return; }
    navigate(`${WORK}/${next.current_app}/${next.current_module}`);
  }

  // I10 §1.1 — one card when an app is done: "✓ CRM is set up. Next: Tickets (3 of 5)" + why + Start.
  function postAppSummary(app: AppDef, _next: { done: string[]; skipped: string[] }, onContinue: () => void) {
    if (appSummaryShown.current.has(app.key)) return;  // I13 §7.4 — one "✓ App is set up" card per app, never twice
    appSummaryShown.current.add(app.key);
    const idx = IMPL_PLAN.findIndex((a) => a.key === app.key);
    const nextApp = IMPL_PLAN[idx + 1];
    const NOTE: Record<string, string> = { crm: "tp_note_crm", tickets: "tp_note_tickets", services: "tp_note_services", omni: "tp_note_omni" };
    push({
      role: "agent",
      renderRich: () => (
        <div className="space-y-1.5 rounded-xl border border-border bg-card p-3 text-sm">
          <div className="flex items-center gap-2 font-semibold text-success"><Check className="h-4 w-4 shrink-0" /> {fill(t("tp_app_set_up"), { app: loc(app.name) })}</div>
          {nextApp && <>
            <div className="font-medium">{fill(t("tp_next_label"), { app: loc(nextApp.name), n: idx + 2, total: IMPL_PLAN.length })}</div>
            <p className="text-xs text-muted-foreground">{t(NOTE[nextApp.key] ?? "")}</p>
          </>}
        </div>
      ),
      buttons: nextApp ? [{ id: "cont", label: fill(t("tp_start_app"), { app: loc(nextApp.name) }), onClick: onContinue }] : undefined,
    });
  }

  function postFinal(skipped: string[]) {
    const id = mid();
    setMessages((p) => [...p, {
      id, role: "agent", text: t("iw_final_title"), sub: t("iw_final_sub"),
      renderRich: () => (
        <div className="space-y-2 rounded-xl border border-border bg-card p-3 text-sm">
          {IMPL_PLAN.map((a) => (
            <div key={a.key}>
              <div className="flex items-center gap-2 font-semibold">{appLogo(a.logo_key) && <img src={appLogo(a.logo_key)} alt="" className="h-5 w-5 rounded object-contain" />}{loc(a.name)}</div>
              {a.steps.filter((s) => skipped.includes(`${a.key}:${s.key}`)).map((s) => (
                <button key={s.key} onClick={() => navigate(`${WORK}/${a.key}/${s.key}`)} className="ms-6 flex items-center gap-1 text-xs text-primary hover:underline">{loc(s.label)} · {t("iw_go_to_it")}</button>
              ))}
            </div>
          ))}
        </div>
      ),
      buttons: [{ id: "send", label: t("iw_send_review"), onClick: () => navigate("/system/apps/senaiy-implementation") }],
    }]);
  }

  // ── typed-message intent router (I5 §3) ────────────────────────────────────
  function onSend(text: string) {
    client(text);
    const low = text.trim().toLowerCase();
    if (/^(next|done|التالي|تم|تمّ)\b/.test(low)) { void doneModule(chatApp!, chatStep!); return; }
    if (/^(skip|تخط)/.test(low)) { void skipModule(chatApp!, chatStep!); return; }
    const chip = composerChip ?? undefined;
    if (chip) setComposerChip(null);
    void route(text, chip);
  }

  async function route(text: string, chip?: string) {
    const low = text.trim().toLowerCase();
    // a target is waiting for its new name (the clarify "Rename" flow / "rename X" with no new name yet)
    if (pendingRename.current) { const tgt = pendingRename.current; pendingRename.current = null; await applyRename(tgt, text.trim()); return; }
    // 4) a person is asked for
    if (/\b(expert|human|person|someone|agent|call me|خبير|شخص|أحد|موظف|اتصل|بشر)\b/.test(low)) { openExpertForm(text, chip); return; }
    // 1) an instruction → do it (anchored at the start so questions aren't misrouted)
    if (/^(add|new|create|أضف|ادخل|أدخل|أنشئ|جديد)\b/.test(low) && chatStep!.data_module) {
      const rows = parseLines(text, chatStep!); if (rows.length) { await addTyped(chatApp!, chatStep!, rows); return; }
    }
    if (/^(rename|call it|سمّ|أعد تسمية|غيّر الاسم|غيّر اسم)/.test(low)) { await doRename(text, chip); return; }
    if (/^(delete|remove|احذف|إزالة|امسح)/.test(low)) { await doDelete(text, chip); return; }
    if (/^(make .*required|اجعل.*مطلوب)/.test(low)) { doMakeRequired(text, chip); return; }
    // 2) a question → answer it
    const isQ = /[?؟]/.test(text) || /^(what|how|why|when|can|does|do|is|are|which|where|ما|ماذا|كيف|لماذا|متى|هل|أين)\b/.test(low);
    if (isQ || answerHelp(text, chip).matched) { postAnswer(text, chip); return; }
    // 3) unclear → ask one short question with options
    clarify(chip);
  }

  const chipName = (chip: string) => chip.split("›").pop()!.trim();
  const recordKey = () => (viewStep?.fields.filter((f) => f.list !== false)[0]?.key ?? "name");
  // Match a record by its name in the current module (exact, then either direction contains) — the chat understands names.
  const findRecord = (name: string) => {
    const n = name.trim().toLowerCase(); const k = recordKey();
    if (!n) return undefined;
    return records.find((r) => (r.data[k] ?? "").toLowerCase() === n)
      ?? records.find((r) => { const rn = (r.data[k] ?? "").toLowerCase(); return rn.length >= 2 && (rn.includes(n) || n.includes(rn)); });
  };
  // Strip a leading verb/article to get the object the client named ("delete the English skill" → "English skill").
  const stripVerb = (text: string, verbs: RegExp) => text.replace(verbs, "").replace(/^(the|a|an|this|that|ال|هذا|هذه)\s+/i, "").trim();

  async function applyRename(target: string, newName: string) {
    if (!target) { agent(t("iw_need_target")); return; }
    if (!newName) { pendingRename.current = target; agent(t("iw_rename_to").replace("{label}", target)); return; }
    setComposerChip(null);
    const key = recordKey();
    const rec = findRecord(target);
    const shown = rec ? (rec.data[key] ?? target) : target;
    if (rec) await api.impl_update_record(viewApp!.key, viewStep!.key, rec.id, { [key]: newName });
    push({ role: "agent", text: t("iw_renamed").replace("{name}", newName), buttons: [{ id: "undo", label: t("iw_undo"), variant: "ghost", onClick: async () => { if (rec) await api.impl_update_record(viewApp!.key, viewStep!.key, rec.id, { [key]: shown }); } }] });
  }

  async function doRename(text: string, chip?: string) {
    const m = text.match(/^(?:rename|call it|سمّ|أعد تسمية|غيّر الاسم|غيّر اسم)\s+(.+?)(?:\s+(?:to|إلى|الى)\s+(.+))?$/i);
    const target = chip ? chipName(chip) : (m?.[1] ?? "").trim();
    const newName = (m?.[2] ?? "").trim();
    await applyRename(target, newName);
  }

  async function doDelete(text: string, chip?: string) {
    const target = chip ? chipName(chip) : stripVerb(text, /^(delete|remove|احذف|إزالة|امسح)\s*/i);
    if (!target) { agent(t("iw_need_target")); return; }
    setComposerChip(null);
    const rec = findRecord(target);
    const key = recordKey();
    const shown = rec ? (rec.data[key] ?? target) : target;
    if (rec) {
      const data = { ...rec.data };
      await api.impl_delete_record(viewApp!.key, viewStep!.key, rec.id);
      push({ role: "agent", text: t("iw_deleted").replace("{name}", shown), buttons: [{ id: "undo", label: t("iw_undo"), variant: "ghost", onClick: async () => { await api.impl_add_records(viewApp!.key, viewStep!.key, [data], "chat"); } }] });
    } else {
      agent(t("iw_deleted").replace("{name}", shown));
    }
  }

  function doMakeRequired(text: string, chip?: string) {
    const target = chip ? chipName(chip) : stripVerb(text, /^make\s*/i).replace(/\s*required\s*$/i, "").trim();
    if (!target) { agent(t("iw_need_target")); return; }
    push({ role: "agent", text: t("iw_made_required").replace("{label}", target), buttons: [{ id: "undo", label: t("iw_undo"), variant: "ghost", onClick: () => undefined }] });
  }

  function clarify(chip?: string) {
    if (chip) {
      const target = chipName(chip);
      push({ role: "agent", text: t("iw_clarify_chip").replace("{label}", target), buttons: [
        { id: "rename", label: t("iw_act_rename"), variant: "secondary", onClick: () => { pendingRename.current = target; agent(t("iw_rename_to").replace("{label}", target)); } },
        { id: "describe", label: t("iw_act_describe"), variant: "secondary", onClick: () => agent(t("iw_describe_hint").replace("{label}", target)) },
        { id: "delete", label: t("iw_act_delete"), variant: "secondary", onClick: () => void doDelete("delete", chip) },
        { id: "explain", label: t("iw_act_explain"), variant: "secondary", onClick: () => postAnswer(target, chip) },
      ] });
    } else {
      push({ role: "agent", text: t("iw_clarify_plain"), buttons: [
        { id: "example", label: t("iw_chip_example"), variant: "secondary", onClick: () => agent(chatStep!.example ? loc(chatStep!.example!) : loc(chatStep!.intro)) },
        { id: "setup", label: t("iw_chip_setup"), variant: "secondary", onClick: () => void setupForMe(chatApp!, chatStep!) },
        { id: "skip", label: t("iw_chip_skip"), variant: "ghost", onClick: () => void skipModule(chatApp!, chatStep!) },
      ] });
    }
  }

  function answerHelp(q: string, ctx?: string, topicId?: string): { text: string; matched: boolean } {
    const hay = `${q} ${ctx ?? ""}`.toLowerCase();
    const hit = (topicId ? chatStep!.help.find((h) => h.id === topicId) : undefined)
      ?? chatStep!.help.find((h) => hay.includes(h.id.toLowerCase()))
      ?? chatStep!.help.find((h) => hay.includes(h.q.en.toLowerCase().slice(0, 6)) || q.includes(h.q.ar.slice(0, 5)));
    if (hit) return { text: `${loc(hit.a)}${hit.example ? `\n\n${loc(hit.example)}` : ""}`, matched: true };
    return { text: t("iw_fallback"), matched: false };
  }
  function postAnswer(q: string, ctx?: string, topicId?: string) {
    const { text, matched } = answerHelp(q, ctx, topicId);
    const id = mid();
    setMessages((p) => [...p, { id, role: "agent", text, buttons: matched
      ? [{ id: "setit", label: t("fl_set_it"), variant: "secondary", onClick: async () => { await api.impl_spend_credit(); markUsed(id, t("fl_set_it")); } }, { id: "no", label: t("fl_no_thanks"), variant: "ghost", onClick: () => markUsed(id, t("fl_no_thanks")) }]
      : [{ id: "expert", label: t("iw_ask_expert"), variant: "secondary", onClick: () => openExpertForm(q, ctx) }] }]);
  }

  // ── Ask an expert (I12) — opens the New-request stepper as a Question (Change → the hands-on types). ──────────
  function openExpertForm(prefill?: string, chip?: string) {
    const moduleKey = `${chatApp!.key}:${chatStep!.key}`;
    const pre = [prefill, chip].filter(Boolean).join(" — ");
    // the chat excerpt attached to the request = the last 5 messages with text (I6)
    const excerpt = messages.filter((m) => m.text && m.role !== "divider").slice(-5)
      .map((m) => `${m.role === "client" ? t("iw_you") : t("iw_brand_senaiy")}: ${m.text}`).join("\n");
    setHelp({ type: "question", typeLocked: true, moduleKey, message: pre, excerpt: excerpt || undefined });
  }

  // ── §5.2/§5.3 referenced positions/organizations created on the fly ────────
  async function ensureRefs(appK: string, modK: string, fieldKey: string, rows: Record<string, string>[], noteKey: string): Promise<string> {
    const existing = new Set((await api.impl_records(appK, modK)).rows.map((r) => (r.data.name ?? "").toLowerCase()));
    const names = [...new Set(rows.map((r) => r[fieldKey]).filter(Boolean).filter((n) => !existing.has(n.toLowerCase())))];
    if (names.length === 0) return "";
    await api.impl_add_records(appK, modK, names.map((n) => ({ name: n })), "chat");
    return t(noteKey).replace("{n}", String(names.length));
  }

  async function addTyped(app: AppDef, step: ModuleStep, rows: Record<string, string>[]) {
    await api.impl_add_records(app.key, step.key, rows, "chat");
    let note = "";
    if (step.key === "members") note = await ensureRefs("sayr-studio", "positions", "position", rows, "iw_created_positions");
    if (step.key === "contacts") note = await ensureRefs("crm", "organizations", "organization", rows, "iw_created_orgs");
    push({
      role: "agent", text: t("iw_added").replace("{n}", String(rows.length)).replace("{label}", loc(step.label)) + (note ? `\n${note}` : ""),
      buttons: [{ id: "undo", label: t("iw_undo"), variant: "ghost", onClick: async () => { await api.impl_undo(app.key, step.key, rows.length); } }],
    });
  }

  // On-screen creates: start-by-acting + group reaction (I5 §5).
  async function onScreenCreate(data: Record<string, string>) {
    await api.impl_add_records(viewApp!.key, viewStep!.key, [data], "screen");
    if (!impl!.started) { void api.impl_start(); if (planMsgId.current) markUsed(planMsgId.current, t("iw_started_done")); }
    if (introMsgId.current) { const iid = introMsgId.current; setMessages((p) => p.map((m) => m.id === iid ? { ...m, chips: undefined } : m)); }
    noticeScreenAdd(viewApp!, viewStep!);
  }
  function noticeScreenAdd(app: AppDef, step: ModuleStep) {
    const key = `${app.key}:${step.key}`;
    const label = loc(step.label);
    const g = groupRef.current;
    if (g && g.key === key) {
      g.count += 1; clearTimeout(g.timer);
      const gid = g.id; const text = t("iw_added").replace("{n}", String(g.count)).replace("{label}", label);
      setMessages((p) => p.map((m) => m.id === gid ? { ...m, text } : m));
      g.timer = setTimeout(() => { groupRef.current = null; }, 10000);
    } else {
      const id = mid();
      setMessages((p) => [...p, { id, role: "agent", text: t("iw_added").replace("{n}", "1").replace("{label}", label) }]);
      groupRef.current = { id, count: 1, key, timer: setTimeout(() => { groupRef.current = null; }, 10000) };
    }
  }

  const onUpdateRecord = async (id: string, d: Record<string, string>) => { await api.impl_update_record(viewApp.key, viewStep!.key, id, d); };
  // I12 §5.1 — deleting a Draft is immediate; deleting an already-saved record asks first.
  const onDeleteRecord = async (id: string) => {
    const rec = (await api.impl_records(viewApp.key, viewStep!.key)).rows.find((r) => r.id === id);
    if (rec && rec.source !== "senaiy-draft") {
      const label = rec.data.name || rec.data.subject || Object.values(rec.data)[0] || "";
      setDelConfirm({ id, label });
      return;
    }
    await api.impl_delete_record(viewApp.key, viewStep!.key, id);
  };

  // ── navigation helpers ───────────────────────────────────────────────────
  const openSidebar = (sidebarKey: string) => {
    const primary = sidebarPrimaryStep(impl, viewApp, sidebarKey);
    navigate(`${WORK}/${viewApp.key}/${primary ? primary.key : sidebarKey}`);
  };
  const pickApp = (appKey: string) => {
    const a = planApp(appKey)!;
    const primary = a.steps.find((s) => moduleStatus(impl, a.key, s.key) !== "done") ?? a.steps[0];
    navigate(`${WORK}/${a.key}/${primary.key}`);
  };
  const viewKey = viewStep?.sidebar_key ?? moduleParam ?? "";
  const seq = planSequence();
  const seqIdx = viewStep ? seq.findIndex(({ app, step }) => app.key === viewApp.key && step.key === viewStep.key) : -1;
  const prev = seqIdx > 0 ? seq[seqIdx - 1] : null;

  const viewLabel = viewStep ? loc(viewStep.label) : (() => {
    for (const node of viewApp.sidebar) { if (isGroup(node)) { const it = node.items.find((i) => i.key === moduleParam); if (it) return loc(it.label); } else if (node.key === moduleParam) return loc(node.label); }
    return moduleParam ?? "";
  })();
  const groupLabel = (() => {
    for (const node of viewApp.sidebar) if (isGroup(node) && node.items.some((it) => it.key === viewKey)) return loc(node.label);
    return null;
  })();

  const moduleIndex = chatApp.steps.findIndex((s) => s.key === chatStep.key) + 1;
  const readOnlyNote = viewStep && previewStatus === "not_started"
    ? t("iw_look_around").replace("{prev}", prev ? loc(prev.step.label) : loc(viewApp.steps[0].label))
    : undefined;
  const allowedUsers = site?.system?.allowed_users ?? 8;
  const creditOut = impl.credit_pct === 0;

  const goLive = impl.review.status === "live";

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <ImplTopBar app={viewApp} impl={impl} onPickApp={pickApp} onAskExpert={() => openExpertForm()} onRestartPhase1={async () => { await api.impl_restart_phase1(); }} />

      <div className="flex min-h-0 flex-1">
        <ChatPanel
          moduleIndex={moduleIndex} totalModules={chatApp.steps.length}
          width={collapsed ? undefined : chatWidth} headerSub={loc(viewApp.name)}
          messages={messages} collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)}
          composerChip={composerChip} onClearChip={() => setComposerChip(null)}
          onSend={onSend} onAttach={onAttachFile}
          inputDisabled={creditOut}
          topChip={backTo && (
            <div className="flex h-8 items-center gap-1.5">
              <button onClick={() => { const b = backTo; setBackTo(null); navigate(`${WORK}/${b.app}/${b.module}`); }}
                className="flex h-8 min-w-0 flex-1 items-center gap-1.5 whitespace-nowrap rounded-lg border border-primary/40 bg-primary/5 px-3 text-[13px] font-medium text-primary hover:bg-primary/10">
                <Undo2 className="h-4 w-4 shrink-0 rtl:rotate-180" /> {fill(t("i8_back_to"), { label: backTo.label })}
              </button>
              <button onClick={() => setBackTo(null)} aria-label={t("i8_dismiss")} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>
            </div>
          )}
          disabledNode={<div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
            <p className="mb-2 text-destructive">{t("iw_credit_out_chat")}</p>
            <Button size="sm" onClick={() => navigate("/billing/coins")}>{t("iw_topup")}</Button>
          </div>}
        />

        {/* The resizable divider (B11 §4) — hidden when the chat is collapsed */}
        {!collapsed && <ChatDivider width={chatWidth} setWidth={setChatWidth} onReset={resetChatWidth} rtl={language === "ar"} />}

        {/* Preview — end side */}
        <div className="relative flex min-w-0 flex-1 flex-col bg-muted/20">
          {/* Toolbar: breadcrumb (start) + navigation group (end) */}
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-background px-3">
            <nav className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-[13px]">
              <button onClick={() => navigate("/system/apps/senaiy-implementation")} className="shrink-0 text-muted-foreground hover:text-foreground">{t("iw_back_to_impl")}</button>
              <span className="shrink-0 text-muted-foreground/50">›</span>
              <button onClick={() => pickApp(viewApp.key)} className="flex shrink-0 items-center gap-1 text-muted-foreground hover:text-foreground">
                {appLogo(viewApp.logo_key) && <img src={appLogo(viewApp.logo_key)} alt="" className="h-4 w-4 rounded object-contain" />}{loc(viewApp.name)}
              </button>
              {groupLabel && <><span className="shrink-0 text-muted-foreground/50">›</span><span className="shrink-0 text-muted-foreground">{groupLabel}</span></>}
              <span className="shrink-0 text-muted-foreground/50">›</span>
              <span className="truncate text-sm font-semibold text-primary">{viewLabel}</span>
            </nav>
            {/* I13 §8.2 — while testing, the toolbar end side is empty; the only Exit test is on the preview bar. */}
            {!testMode && (
              <>
                <Button variant="secondary" size="sm" onClick={enterTest}><FlaskConical className="h-4 w-4" /> {t("iw_test")}</Button>
                <Button variant="ghost" size="sm" disabled={!prev} onClick={() => prev && navigate(`${WORK}/${prev.app.key}/${prev.step.key}`)}>
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("iw_previous")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => skipModule(chatApp, chatStep)}>{t("iw_skip_now")}</Button>
                <Button size="sm" onClick={() => doneModule(chatApp, chatStep)}>{t("iw_save_next")} <ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
              </>
            )}
          </div>

          {/* App card — in Test mode it gets a sky frame + a slim bar (I12 §7); the header never changes */}
          <div className="min-h-0 flex-1 overflow-hidden p-3">
            <div className={cn("relative flex h-full flex-col overflow-hidden rounded-2xl border bg-background shadow-sm", testMode ? "border-sky-400 ring-2 ring-sky-400" : "border-border")}>
              {testMode && (
                <div className="flex h-10 shrink-0 items-center gap-2 border-b border-sky-400/40 bg-sky-50 px-3 text-[13px] text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                  <FlaskConical className="h-4 w-4 shrink-0" />
                  <span className="font-semibold">{t("iw_test_mode_title")}</span>
                  <span className="truncate text-sky-700/80 dark:text-sky-300/80">{t("iw_test_mode_body")}</span>
                  <button onClick={() => exitTest()} className="ms-auto shrink-0 font-medium hover:underline">{t("iw_exit_test")}</button>
                </div>
              )}
              <div className="flex min-h-0 flex-1 overflow-hidden">
              <AppSidebar app={viewApp} impl={impl} viewingKey={viewKey} onOpen={openSidebar} />
              <main className="min-w-0 flex-1 overflow-y-auto p-5">
                {!viewStep
                  ? <div className="grid h-full place-items-center p-6 text-center"><div className="max-w-sm"><h2 className="mb-1 text-base font-semibold">{viewLabel}</h2><p className="text-sm text-muted-foreground">{t("iw_look_plain")}</p></div></div>
                  : viewStep.key === "configuration"
                  ? <ConfigPage app={viewApp} impl={impl} />
                  : viewStep.key === "connectors"
                  ? <ConnectorsPage moduleKey={`${viewApp.key}:${viewStep.key}`} demo={connDemo ?? undefined} goLive={goLive} testMode={testMode} onNotListed={postNotListed} />
                  : viewStep.key === "channels"
                  ? <ChannelsPage />
                  : viewStep.key === "field_library"
                  ? <FieldLibrary app={viewApp} step={viewStep} rows={records} pulse={pulse} onAsk={onAsk} onScreenCreate={onScreenCreate} />
                  : <ModuleView app={viewApp} step={viewStep} rows={records} pulse={pulse}
                      onScreenCreate={onScreenCreate} onUpdate={onUpdateRecord} onDelete={onDeleteRecord} readOnlyNote={readOnlyNote}
                      usersInfo={viewStep.key === "members" ? { used: records.length, total: allowedUsers } : undefined}
                      headerExtra={viewStep.data_module ? (
                        <Button variant="secondary" size="sm" className={bringPulse ? "ring-2 ring-primary ring-offset-2 ring-offset-background animate-pulse" : undefined} onClick={() => showBringCard(viewApp, viewStep!)}><Upload className="h-4 w-4" /> {t("i7_bring_old_data")}</Button>
                      ) : undefined} />}
              </main>
              </div>
            </div>
          </div>

          {/* I8 — presenter shortcuts (bottom-start, 12px above the test-env strip) */}
          {presenterOn && (
            <div className="absolute bottom-10 start-3 z-20 flex flex-col gap-2">
              <PresenterShortcut icon={Plug} label={t("i8_demo_connections")} open={shortcutMenu === "conn"} onToggle={() => setShortcutMenu((m) => (m === "conn" ? null : "conn"))}
                options={[{ label: t("i8_show_module"), onClick: () => shortcutConn() }]} />
              <PresenterShortcut icon={Database} label={t("i8_demo_old_data")} open={shortcutMenu === "data"} onToggle={() => setShortcutMenu((m) => (m === "data" ? null : "data"))}
                options={[{ label: t("i8_show_module"), onClick: () => shortcutData("show") }, { label: t("i8_upload_sample"), onClick: () => shortcutData("upload") }]} />
            </div>
          )}
        </div>
      </div>

      {/* hidden file input for chat-triggered upload */}
      <input id="iw-hidden-file" type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onAttachFile(f); e.target.value = ""; }} />

      {/* "Book our team" (I11 §4) — opened from the plan question / a data module / Ask an expert */}
      {help && <HelpRequestFlow open onOpenChange={(v) => !v && setHelp(null)} prefill={help} onResult={handleHelpResult} />}

      {/* I12 §5.1 — confirm before deleting an already-saved record */}
      <Dialog open={!!delConfirm} onOpenChange={(v) => !v && setDelConfirm(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{fill(t("iw_del_title"), { label: delConfirm?.label ?? "" })}</DialogTitle>
            <DialogDescription>{t("iw_del_body")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDelConfirm(null)}>{t("iw_cancel")}</Button>
            <Button variant="destructive" onClick={async () => { if (delConfirm) await api.impl_delete_record(viewApp!.key, viewStep!.key, delConfirm.id); setDelConfirm(null); }}>{t("iw_delete")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  function onAsk(q: string, ctx?: string, topicId?: string) { client(ctx ? `${ctx} — ${q}` : q); postAnswer(q, ctx, topicId); }
}

/** I12 §5.4 — the end screen after every module is set up and saved. */
function useCountUp(target: number, run: boolean, ms = 1000) {
  const [n, setN] = useState(run ? 0 : target);
  useEffect(() => {
    if (!run) { setN(target); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (now: number) => { const p = Math.min(1, (now - t0) / ms); setN(Math.round(p * target)); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [target, run, ms]);
  return n;
}

/** I15 §6 — the celebratory end screen: two columns, Senaiy full-body on a teal glow, confetti, 2 count-up
 *  stats, and the apps as a vertical list that pops in. */
function ImplDone({ impl, firstName, onOpen }: { impl: ImplState; firstName: string; onOpen: () => void }) {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const loc = (l: Loc) => fmtLoc(l, language);
  const company = useApi(["get_settings"], api.get_settings).data?.company?.name || "Rihlat Travel";
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animate = !reduce;
  useEffect(() => { if (animate) celebrate(undefined, language === "ar"); }, [animate, language]);

  const modulesN = IMPL_PLAN.reduce((s, a) => s + a.steps.length, 0);
  const apps = useCountUp(IMPL_PLAN.length, animate), mods = useCountUp(modulesN, animate);
  const stats: [number, string][] = [[apps, t("iw_stat_apps")], [mods, t("iw_stat_modules")]];
  const twoCol = IMPL_PLAN.length > 6;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ImplTopBar app={IMPL_PLAN[0]} impl={impl} onPickApp={() => {}} onAskExpert={() => navigate("/help/requests/new?category=expert")} />
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 grid h-[min(640px,calc(100%-40px))] w-[min(1080px,calc(100%-48px))] -translate-x-1/2 -translate-y-1/2 grid-cols-[380px_1fr] items-center gap-14">
          <div className="relative grid h-full min-h-0 place-items-center">
            <div className="absolute h-[440px] w-[440px] animate-[implPulse_2.8s_ease-in-out_infinite] rounded-full" style={{ background: "radial-gradient(circle, rgba(17,191,157,.8), transparent 66%)" }} />
            <img src={senaiyThumbsUp} alt="" className={cn("relative z-[2] h-full max-h-[600px] object-contain drop-shadow-[0_30px_50px_rgba(0,0,0,.55)]", animate && "animate-[implPop_.45s_cubic-bezier(.2,.9,.3,1.3)]")} />
          </div>
          <div className="min-w-0">
            <h1 className="mb-2 text-[34px] font-bold leading-tight">{fill(t("iw_end_title"), { name: firstName })}</h1>
            <p className="mb-[18px] text-muted-foreground"><b className="text-foreground">{company}</b> {t("iw_end_sub2")}</p>
            <div className="mb-5 flex gap-3">
              {stats.map(([v, label], i) => (
                <div key={i} className="min-w-0 flex-1 rounded-2xl border border-border bg-foreground/[0.05] px-4 py-2.5">
                  <div className="text-[26px] font-bold leading-tight">{v}</div>
                  <div className="text-[13px] text-muted-foreground">{label}</div>
                </div>
              ))}
            </div>
            <div className={cn("gap-1.5", twoCol ? "grid grid-cols-2" : "flex flex-col")}>
              {IMPL_PLAN.map((a, i) => (
                <div key={a.key} className={cn("flex h-[50px] items-center gap-3 rounded-[14px] border border-border bg-foreground/[0.04] px-4", animate && "animate-[implPop_.45s_cubic-bezier(.2,.9,.3,1.3)_both]")} style={animate ? { animationDelay: `${150 + i * 90}ms` } : undefined}>
                  {appLogo(a.logo_key) && <img src={appLogo(a.logo_key)} alt="" className="h-8 w-8 shrink-0 object-contain" />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{loc(a.name)}</div>
                    <div className="truncate text-xs text-muted-foreground">{fill(t("iw_modules_set"), { n: a.steps.length })}</div>
                  </div>
                  <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-success text-white"><Check className="h-3.5 w-3.5" /></span>
                </div>
              ))}
            </div>
            <Button className="mt-5 h-12 gap-2 px-6 text-[15px]" onClick={onOpen}>{t("iw_open_workspace")}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** I15 §5.5 — the "system that isn't listed" inline chat form. */
function NotListedCard({ t, onSend }: { t: (k: string) => string; onSend: () => void }) {
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  return (
    <div className="rounded-xl border border-border bg-card p-3 text-sm">
      <div className="mb-2 text-[13px] text-muted-foreground">{t("cn_not_listed_ask")}</div>
      <div className="space-y-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("cn_sys_name")} className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary" />
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary" />
      </div>
      <div className="mt-2"><Button size="sm" disabled={!name.trim()} onClick={onSend}>{t("iw_send")}</Button></div>
    </div>
  );
}

/** Mock-parse an uploaded XLSX into plausible rows for a module (I9 §3.1) — ~2% blank emails so the level is Medium. */
function mockImportRows(step: ModuleStep, n: number): Parsed {
  const fields = step.fields.filter((f) => f.list !== false);
  const columns = fields.map((f) => f.label.en);
  const rows = Array.from({ length: n }, (_, i) => {
    const o: Record<string, string> = {};
    fields.forEach((f) => {
      if (f.type === "email") o[f.label.en] = i % 50 === 0 ? "" : `row${i + 1}@example.com`;
      else if (f.type === "phone") o[f.label.en] = `+96650${String(1000000 + i).slice(-7)}`;
      else if (f.type === "number") o[f.label.en] = String((i % 9) + 1);
      else o[f.label.en] = `${f.label.en} ${i + 1}`;
    });
    return o;
  });
  return { columns, rows, isCsv: true };
}

/** I8 — a faint 28px round presenter button that opens a tiny menu above it. Presentation-only. */
function PresenterShortcut({ icon: Icon, label, open, onToggle, options }: {
  icon: React.ComponentType<{ className?: string }>; label: string; open: boolean; onToggle: () => void; options: { label: string; onClick: () => void }[];
}) {
  return (
    <div className="relative">
      {open && (
        <div className="absolute bottom-full mb-2 start-0 z-30 w-48 overflow-hidden rounded-xl border border-border bg-card p-1 shadow-xl">
          {options.map((o) => (
            <button key={o.label} onClick={o.onClick} className="block w-full rounded-lg px-2.5 py-1.5 text-start text-sm hover:bg-muted">{o.label}</button>
          ))}
        </div>
      )}
      <TooltipProvider delayDuration={200}><Tooltip><TooltipTrigger asChild>
        <button onClick={onToggle} aria-label={label}
          className={`grid h-7 w-7 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-opacity hover:opacity-100 ${open ? "opacity-100" : "opacity-35"}`}>
          <Icon className="h-3.5 w-3.5" />
        </button>
      </TooltipTrigger><TooltipContent side="right">{label}</TooltipContent></Tooltip></TooltipProvider>
    </div>
  );
}

/** The plan-message data question (I7 §1) — single-use chips: spreadsheets / another system / fresh. */
function PlanDataQuestion({ t, onSpreadsheets, onSystem, onFresh }: { t: (k: string) => string; onSpreadsheets: () => void; onSystem: () => void; onFresh: () => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const pick = (k: string, fn: () => void) => { if (chosen) return; setChosen(k); fn(); };
  const chip = (k: string) => `rounded-full border px-3 py-1 text-xs ${chosen === k ? "border-primary bg-primary/10 text-primary" : chosen ? "border-border text-muted-foreground/50" : "border-border text-foreground hover:border-primary/50"}`;
  return (
    <div className="mt-2 space-y-2 border-t border-border pt-3">
      <div className="text-sm font-medium">{t("i7_data_q")}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!!chosen} onClick={() => pick("ss", onSpreadsheets)} className={chip("ss")}>{t("i7_data_q_spreadsheets")}</button>
        <button type="button" disabled={!!chosen} onClick={() => pick("sys", onSystem)} className={chip("sys")}>{t("i7_data_q_system")}</button>
        <button type="button" disabled={!!chosen} onClick={() => pick("no", onFresh)} className={chip("no")}>{t("i7_data_q_fresh")}</button>
      </div>
    </div>
  );
}

// Parse typed record lines → field-keyed objects (I4 §9 contact-line parser).
function parseLines(text: string, step: ModuleStep): Record<string, string>[] {
  const order = step.chat_fields ?? step.fields.filter((f) => f.list !== false).map((f) => f.key);
  const listFields: { key: string }[] = order.map((k) => ({ key: k }));
  const required = step.fields.filter((f) => f.required);
  const firstKey = listFields[0]?.key ?? "name";
  const stripped = text.replace(/^\s*(add|أضف|ادخل|أدخل|new|create|أنشئ)\s+/i, "").trim();
  const lines = stripped.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const toRecord = (cells: string[]): Record<string, string> => { const o: Record<string, string> = {}; cells.forEach((c, i) => { if (listFields[i]) o[listFields[i].key] = c.trim(); }); return o; };
  if (lines.length > 1) return lines.map((l) => toRecord(l.split(","))).filter((r) => Object.values(r).some(Boolean));
  const line = lines[0] ?? "";
  if (required.length <= 1) {
    const items = line.split(/,|\band\b|،|\sو\s/).map((s) => s.trim()).filter(Boolean);
    if (items.length > 1) return items.map((it) => ({ [firstKey]: it }));
  }
  const rec = toRecord(line.split(","));
  return Object.values(rec).some(Boolean) ? [rec] : [];
}
