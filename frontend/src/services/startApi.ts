/**
 * Customer-onboarding (O2) API — the /start journey. Same mock-store pattern as services/api.ts: async reducers
 * over the store, React-Query keyed by [fn, ...args]. The offer math reuses lib/onboarding/config.ts (which reuses
 * billing.ts), so what the visitor is quoted equals the workspace they land in. Backend phase swaps the bodies.
 */
import { queryClient } from "@/lib/queryClient";
import { getState, setState, provisionClient } from "@/lib/store";
import { freshImpl } from "@/lib/implementation/state";
import type { StoreState, StartFlowAnswers, StartAccount, MarketplaceItem, Loc, Agent } from "@/data/types";
import {
  industryByKey, PKG_NAME, tierForUsers, sizeLabel,
  itemMonthlyBilling, yearlyPerMonth, challengeById,
  CHALLENGE_AGENT, CONNECTIONS, connectionById, type ConnLevel,
} from "@/lib/onboarding/config";
import {
  connectionPrice, dataPrice, dataLevel, setupCreditCoins, coinsToSar, APP_HOURS, teamPrice,
  workloadFromCustomers, type DataLevel,
} from "@/lib/onboarding/pricing";
import { countryByCode, vatFor, currencyFor } from "@/lib/onboarding/geo";
import { agentPlanPrice, agentAllowance } from "@/lib/derive";
import { agentAvatar, AGENT_AVATAR } from "@/lib/agents";
import type { DataSource } from "@/data/types";

const touch = () => queryClient.invalidateQueries();
async function ok<T>(v: T): Promise<T> { return v; }
const round = (n: number) => Math.round(n * 100) / 100;
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
const flow = (s: StoreState) => s.start_flow;

/** The industry's package; industries without a dedicated package fall back to ServeFast (all follow the same steps). */
function industryPkg(d: StoreState): string | undefined {
  const raw = industryByKey(flow(d).answers.industry)?.pkg;
  if (!raw) return undefined;
  return d.marketplace.some((m) => m.id === raw) ? raw : "mk-servefast";
}

// Challenge → the real agent record id (the three ServeFast job titles, U5 §4.2).
const AGENT_OF: Record<string, string> = { customer_service: "agent-customer-service", sales: "agent-sales", ops: "agent-operations" };
function recommendedAgentIds(d: StoreState): string[] {
  const set = new Set<string>();
  (flow(d).answers.challenges ?? []).forEach((cid) => { const k = CHALLENGE_AGENT[cid]; if (k && AGENT_OF[k]) set.add(AGENT_OF[k]); });
  return [...set];
}
/** Agents ADDED to the offer = the keys of agent_plans. */
function offerAgentPlans(d: StoreState): Record<string, string> {
  return Object.fromEntries(Object.entries(flow(d).agent_plans ?? {}).filter(([, p]) => p));
}
// Which package each agent belongs to (its group heading in step 5).
const AGENT_PKG: Record<string, string> = {
  "agent-customer-service": "mk-servefast", "agent-sales": "mk-servefast", "agent-operations": "mk-servefast", "agent-matching": "mk-servefast",
  "agent-graphic": "mk-sada", "agent-social": "mk-sada", "agent-performance": "mk-saqr", "agent-governance": "mk-saqr",
};
const AGENT_SENTENCE: Record<string, Loc> = {
  "agent-customer-service": { ar: "يردّ على العملاء عبر قنواتك ويحوّل ما يحتاج إلى متابعة.", en: "Replies to customers across your channels and routes what needs a follow-up." },
  "agent-sales": { ar: "يتابع العملاء المحتملين ويجهّز عروض الأسعار بسرعة.", en: "Follows up leads and prepares quotations quickly." },
  "agent-operations": { ar: "يوزّع الطلبات ويراقب المواعيد ويحذّر قبل أي تأخّر.", en: "Assigns requests, watches deadlines and warns before anything is late." },
  "agent-matching": { ar: "يدقّق المستندات ويطابقها بالقواعد قبل الاعتماد.", en: "Audits documents and matches them to the rules before approval." },
  "agent-graphic": { ar: "يصمّم منشورات وصورًا على هويّتك بسرعة.", en: "Designs on-brand posts and images quickly." },
  "agent-social": { ar: "يكتب ويجدول منشورات قنواتك ويردّ على التعليقات.", en: "Writes and schedules your posts and replies to comments." },
  "agent-performance": { ar: "يراقب مؤشّراتك ويبرز ما يحتاج انتباهك.", en: "Watches your KPIs and surfaces what needs your attention." },
  "agent-governance": { ar: "ينظّم مراجعات الأداء ويتابع القرارات حتى تُنفّذ.", en: "Runs performance reviews and follows decisions until they're done." },
};
export interface AgentPlanOpt { key: string; price: number; credits: number }
export interface AgentOption { id: string; name: Loc; avatar?: string; pkg: string; app: string; also_in: string[]; sentence: Loc; because?: Loc; recommended: boolean; plan?: string; plans: AgentPlanOpt[] }
// An agent's works_in app ids (app-*) → the solution's catalogue app ids (ca-*), so agents group under the app (O6 §4.2).
const AGENT_APP: Record<string, string> = { "app-crm": "ca-crm", "app-omnichannel": "ca-omni", "app-ticket-management": "ca-ticket", "app-service-management": "ca-service" };
/** The agents offered in step 3, grouped by the APP they work in (O6 §4.2). No prices are shown on the step. */
export const get_agent_options = () => {
  const d = getState();
  // The apps in the chosen solution (ca-* ids) — an agent appears if it works in at least one of them.
  const solutionApps = new Set(buildOffer(d).items.filter((i) => i.on).flatMap((i) => i.apps.map((ap) => ap.id)));
  const plans = flow(d).agent_plans ?? {};
  const opts: AgentOption[] = d.agents
    .filter((ag) => !ag.is_custom) // O11 §5 — a new client is offered catalogue agents only, not "Built for you" ones
    .map((ag) => { const apps = (ag.works_in ?? []).map((w) => AGENT_APP[w]).filter((x): x is string => !!x && solutionApps.has(x)); return { ag, apps }; })
    .filter(({ apps }) => apps.length > 0)
    .map(({ ag, apps }) => ({
      id: ag.id, name: ag.name, avatar: agentAvatar(AGENT_AVATAR[ag.id]), pkg: AGENT_PKG[ag.id] ?? "",
      app: apps[0], also_in: apps.slice(1),
      sentence: AGENT_SENTENCE[ag.id] ?? ag.desc ?? { ar: "", en: "" }, because: undefined, recommended: false, plan: plans[ag.id],
      plans: ["on_call", "part_time", "full_time"].map((k) => ({ key: k, price: round(agentPlanPrice(ag, d.config, k)), credits: agentAllowance(ag, d.config, k) })),
    }));
  return ok(opts);
};
function becauseForAgent(d: StoreState, id: string): Loc | undefined {
  const cid = (flow(d).answers.challenges ?? []).find((c) => AGENT_OF[CHALLENGE_AGENT[c] ?? ""] === id);
  return cid ? challengeById(cid)?.title : undefined;
}
/** Click a plan tile: pick that plan, or deselect if it was already the chosen plan. */
export const start_pick_agent_plan = async (id: string, plan: string) => {
  setState((d) => {
    const plans = { ...(d.start_flow.agent_plans ?? {}) };
    if (plans[id] === plan) delete plans[id]; else plans[id] = plan;
    d.start_flow.agent_plans = plans; return d;
  });
  touch(); return get_agent_options();
};
// Screen 1 answer (Would you like AI agents?) — set the value; the dock's Next advances.
export const start_set_want_agents = async (val: "yes" | "no") => {
  setState((d) => {
    d.start_flow.answers.want_agents = val;
    if (val === "no") d.start_flow.agent_plans = {};
    return d;
  });
  touch(); return get_start_flow();
};
/** "No agents" → mark both agent screens done and jump to the account step. */
export const start_skip_agents = async () => {
  setState((d) => {
    d.start_flow.answers.done = [...new Set([...(d.start_flow.answers.done ?? []), "agents_intro", "agents_choose"])];
    d.start_flow.agent_plans = {}; d.start_flow.revisit = undefined; d.start_flow.step = 4;
    return d;
  });
  touch(); return get_start_flow();
};
/** Finish step 3: mark the choose screen done and move to the account step (cursor end). */
export const start_finish_agents = () => start_advance("agents_choose");
/** The success screen was shown — never show it again this session (O6 §6). */
export const start_mark_welcome_seen = async () => {
  setState((d) => { d.start_flow.welcome_seen = true; return d; });
  touch(); return get_start_flow();
};
/** Set the chosen challenges live WITHOUT clearing a revisit (so toggling on the Back-visited screen is safe). */
export const start_set_challenges = async (ids: string[]) => {
  setState((d) => { d.start_flow.answers.challenges = ids; return d; });
  touch(); return get_start_flow();
};

// ── Read ───────────────────────────────────────────────────────────────────
export const get_start_flow = () => ok({ ...getState().start_flow });

// ── Write answers / navigate ────────────────────────────────────────────────
export const start_update = async (patch: Partial<StartFlowAnswers>) => {
  // Answering clears any revisit so the pipeline resumes at the real first-unanswered question.
  setState((d) => { d.start_flow.answers = { ...d.start_flow.answers, ...patch }; d.start_flow.revisit = undefined; return d; });
  touch(); return get_start_flow();
};
/** Prefill answers from the message box WITHOUT moving the cursor (keeps any revisit). O7 §3. */
export const start_prefill = async (patch: Partial<StartFlowAnswers>) => {
  setState((d) => { d.start_flow.answers = { ...d.start_flow.answers, ...patch }; return d; });
  touch(); return get_start_flow();
};
export const start_goto = async (step: number) => {
  setState((d) => { d.start_flow.step = step; d.start_flow.revisit = undefined; return d; });
  touch(); return get_start_flow();
};
/** Jump to a specific question (Back / Edit / stepper) without losing later answers. */
export const start_revisit = async (qid?: string) => {
  setState((d) => { d.start_flow.revisit = qid; return d; });
  touch(); return get_start_flow();
};

// The linear order of the question/screen cursor across steps 1–3 (steps 4–6 use flow.step). O6 §1.
const PIPE = ["company", "location", "users", "solution", "agents_intro", "agents_choose"];
/** Save this screen's answer, mark it done, and move the cursor to the next screen (or into the account step). */
export const start_advance = async (qid: string, patch: Partial<StartFlowAnswers> = {}) => {
  setState((d) => {
    d.start_flow.answers = { ...d.start_flow.answers, ...patch, done: [...new Set([...(d.start_flow.answers.done ?? []), qid])] };
    const nxt = PIPE[PIPE.indexOf(qid) + 1];
    if (nxt) d.start_flow.revisit = nxt; else { d.start_flow.revisit = undefined; d.start_flow.step = 4; } // → Your account
    return d;
  });
  touch(); return get_start_flow();
};
/** Step the cursor back one screen. */
export const start_back = async (qid: string) => {
  setState((d) => { d.start_flow.revisit = PIPE[Math.max(0, PIPE.indexOf(qid) - 1)]; return d; });
  touch(); return get_start_flow();
};
export const start_set_path = async (path: StoreState["start_flow"]["path"]) => {
  setState((d) => { d.start_flow.path = path; return d; });
  touch(); return get_start_flow();
};

// ── Recommendation (no prices) ───────────────────────────────────────────────
const groupKind = (g: string): "industry" | "addon" | "complementary" =>
  g === "industry" ? "industry" : g === "addon" ? "addon" : "complementary";

/** The marketplace ids recommended by the chosen challenges (extras beyond the industry package). */
function recommendedExtras(d: StoreState): string[] {
  const a = flow(d).answers; const pkg = industryPkg(d);
  const ids: string[] = [];
  (a.challenges ?? []).forEach((cid) => {
    const c = challengeById(cid); if (!c) return;
    if (c.rec.startsWith("mk-") && c.rec !== pkg && !ids.includes(c.rec)) ids.push(c.rec);
  });
  return ids;
}
/** The first chosen challenge whose recommendation points at `target` (a ca-* app or mk-* item). */
function becauseFor(d: StoreState, target: string): Loc | undefined {
  const a = flow(d).answers;
  const cid = (a.challenges ?? []).find((x) => challengeById(x)?.rec === target);
  return cid ? challengeById(cid)!.title : undefined;
}

export const start_recommend = async () => {
  // Agents are chosen in step 5 (nothing preselected there); here we only compute the package recommendations.
  setState((d) => { d.start_flow.recommended = recommendedExtras(d); return d; });
  touch(); return get_start_flow();
};

// ── The offer (prices appear only after the account exists) ──────────────────
export interface OfferApp { id: string; name: Loc; logo_key?: string; summary?: Loc; because?: Loc }
export interface OfferItem {
  id: string; name: Loc; logo_key?: string; kind: "industry" | "addon" | "complementary";
  apps: OfferApp[]; because?: Loc; monthly: number; yearly: number; core: boolean; on: boolean;
}
export interface OfferAgent { id: string; name: Loc; avatar?: string; plan: string; price: number; credits: number; app?: string; because?: Loc }
export interface OfferConnection { id: string; name: string; level: ConnLevel; mark: string; price: number; assessed: boolean }
export interface OfferSource { id: string; label: Loc; level: DataLevel; price: number }
export interface OfferView {
  ready: boolean; tier: number; size: Loc; users: number;
  items: OfferItem[]; agents: OfferAgent[];
  connections: OfferConnection[]; sources: OfferSource[];
  team_option: "none" | "starter" | "consultation"; team_price: number;
  billing: "yearly" | "monthly";
  solution_month: number; agents_month: number; every_month: number; solution_annual: number; agents_annual: number;
  setup_coins: number; setup_price: number; setup_full: number; connections_total: number; data_total: number;
  vat_rate: number; currency: string; today_subtotal: number; vat_today: number; pay_today: number;
  offer_id?: string;
}

function itemOf(d: StoreState, id: string): MarketplaceItem | undefined { return d.marketplace.find((m) => m.id === id); }
// Apps referenced by id but not in catalog_apps (Sada's apps) — resolve a display name + logo.
const APP_FALLBACK: Record<string, { name: Loc; logo: string }> = {
  "app-content": { name: { ar: "إدارة المحتوى", en: "Content Management" }, logo: "content-management" },
  "app-publish": { name: { ar: "إدارة النشر", en: "Publish Management" }, logo: "publish-management" },
};
function appsOf(d: StoreState, item: MarketplaceItem): OfferApp[] {
  return (item.app_ids ?? []).map((aid) => {
    const ca = d.catalog_apps.find((c) => c.id === aid); const fb = APP_FALLBACK[aid];
    return { id: aid, name: ca?.name ?? fb?.name ?? { ar: aid, en: aid }, logo_key: ca?.logo_key ?? fb?.logo, summary: ca?.summary, because: becauseFor(d, aid) };
  });
}

/** O6 §1.1 / §3: the offer carries ONLY the industry package — no add-ons, no complementary packages. */
function offerIds(d: StoreState): string[] {
  const pkg = industryPkg(d);
  return pkg ? [pkg] : [];
}

export function buildOffer(d: StoreState): OfferView {
  const a = flow(d).answers; const pkg = industryPkg(d);
  const users = a.users ?? 12; const tier = tierForUsers(users);
  const code = (a.country ?? "SA").toUpperCase();
  const vat = vatFor(code); const currency = currencyFor(code);
  const removed = new Set(d.start_flow.removed ?? []);
  const billing = d.start_flow.billing ?? "yearly";
  const withTeam = d.start_flow.with_team ?? true;
  const ids = offerIds(d);

  const items: OfferItem[] = ids.map((id) => {
    const it = itemOf(d, id)!; const monthly = itemMonthlyBilling(it, tier);
    return {
      id, name: it.name, logo_key: it.logo_key, kind: groupKind(it.group),
      apps: appsOf(d, it), because: id === pkg ? undefined : becauseFor(d, id),
      monthly, yearly: yearlyPerMonth(monthly), core: id === pkg, on: id === pkg || !removed.has(id),
    };
  });
  const onItems = items.filter((i) => i.on);

  // AI agents added (monthly × 12). Workload = plan key; price from the plan ratio.
  const plans = offerAgentPlans(d);
  const agents: OfferAgent[] = Object.entries(plans).map(([id, plan]) => {
    const ag = d.agents.find((x) => x.id === id);
    const cid = (a.challenges ?? []).find((c) => AGENT_OF[CHALLENGE_AGENT[c] ?? ""] === id);
    return {
      id, name: ag?.name ?? { ar: id, en: id }, avatar: agentAvatar(AGENT_AVATAR[id]),
      plan, price: ag ? round(agentPlanPrice(ag, d.config, plan)) : 0, credits: ag ? agentAllowance(ag, d.config, plan) : 0,
      app: AGENT_APP[ag?.works_in?.[0] ?? ""], because: cid ? challengeById(cid)?.title : undefined,
    };
  });

  // Connections the client chose — each priced by its level; typed ones are "assessed" (no price yet).
  const chosenConn = d.start_flow.connections ?? [];
  const connections: OfferConnection[] = [
    ...chosenConn.map((id) => { const c = connectionById(id)!; return { id, name: c.name, level: c.level, mark: c.mark, price: connectionPrice(c.level), assessed: false }; }),
    ...(d.start_flow.custom_connections ?? []).map((name) => ({ id: `custom:${name}`, name, level: "medium" as ConnLevel, mark: "", price: 0, assessed: true })),
  ];
  const connectionsTotal = round(connections.reduce((s, c) => s + c.price, 0));

  // Data move — each source priced by its computed level.
  const sources: OfferSource[] = (d.start_flow.old_data === "yes" ? d.start_flow.old_data_sources ?? [] : []).map((s) => {
    const lvl = dataLevel(s);
    return { id: s.id, label: sourceLabel(s), level: lvl, price: dataPrice(lvl) };
  });
  const dataTotal = round(sources.reduce((s, x) => s + x.price, 0));

  // Setup credit (Sewar's agents): (12 + app hours) × size factor × 105 coins; yearly billing halves the SAR.
  const appHours: number[] = onItems.flatMap((it) => it.apps.length ? it.apps.map((ap) => APP_HOURS[ap.id] ?? 8) : [APP_HOURS[it.id] ?? 8]);
  const setupCoins = setupCreditCoins(appHours, users);
  const setupFull = coinsToSar(setupCoins);
  const setupPrice = billing === "yearly" ? round(setupFull / 2) : setupFull;

  // Optional team hours.
  const teamOption = d.start_flow.team_option ?? "none";
  const teamP = teamPrice(teamOption);

  const solutionMonth = round(onItems.reduce((s, i) => s + (billing === "yearly" ? i.yearly : i.monthly), 0));
  const agentsMonth = round(agents.reduce((s, ag) => s + ag.price, 0));
  const everyMonth = round(solutionMonth + agentsMonth);
  const solutionAnnual = round(onItems.reduce((s, i) => s + i.monthly / 1.2, 0) * 10);
  const agentsAnnual = round(agentsMonth * 12);

  const todaySubtotal = round(setupPrice + connectionsTotal + dataTotal + teamP);
  const vatToday = round(todaySubtotal * vat);
  return {
    ready: !!d.start_flow.verified, tier, size: sizeLabel(tier), users,
    items, agents, connections, sources,
    team_option: teamOption, team_price: teamP,
    billing,
    solution_month: solutionMonth, agents_month: agentsMonth, every_month: everyMonth,
    solution_annual: solutionAnnual, agents_annual: agentsAnnual,
    setup_coins: setupCoins, setup_price: setupPrice, setup_full: round(setupFull), connections_total: connectionsTotal, data_total: dataTotal,
    vat_rate: vat, currency, today_subtotal: todaySubtotal, vat_today: vatToday, pay_today: round(todaySubtotal + vatToday),
    offer_id: d.start_flow.offer_id,
  };
}
function sourceLabel(s: DataSource): Loc {
  if (s.type === "spreadsheet") return { ar: "جداول", en: "Spreadsheets" };
  if (s.type === "paper") return { ar: "ورق", en: "Paper" };
  return { ar: s.system || "نظام آخر", en: s.system || "Another system" };
}
export const get_offer = () => ok(buildOffer(getState()));

/** The chosen industry package explained (O6 §3) — headline, description and its apps with summary + benefits. */
export const get_solution = () => {
  const d = getState();
  const pkg = industryPkg(d);
  const item = d.marketplace.find((m) => m.id === pkg);
  if (!item) return ok(null);
  const apps = (item.app_ids ?? []).map((id) => {
    const ca = d.catalog_apps.find((c) => c.id === id);
    return { id, name: ca?.name ?? { ar: id, en: id }, logo_key: ca?.logo_key, summary: ca?.summary, benefits: ca?.benefits ?? [] };
  });
  return ok({ id: item.id, name: item.name, logo_key: item.logo_key, headline: item.headline, description: item.description, apps });
};

export const start_set_billing = async (billing: "yearly" | "monthly") => {
  setState((d) => { d.start_flow.billing = billing; return d; }); touch(); return get_offer();
};
export const start_set_team = async (withTeam: boolean) => {
  setState((d) => { d.start_flow.with_team = withTeam; return d; }); touch(); return get_offer();
};
export const start_set_users = async (users: number) => {
  // The offer tier tops out at 300; >300 is the special-pricing path, reached from step 1 only.
  setState((d) => { d.start_flow.answers.users = Math.min(300, Math.max(1, users)); return d; }); touch(); return get_offer();
};
export const start_toggle_item = async (id: string, on: boolean) => {
  setState((d) => {
    const removed = new Set(d.start_flow.removed ?? []); const added = new Set(d.start_flow.added ?? []);
    const recommended = new Set(d.start_flow.recommended ?? []);
    if (on) { removed.delete(id); if (!recommended.has(id)) added.add(id); }
    else { added.delete(id); removed.add(id); }
    d.start_flow.removed = [...removed]; d.start_flow.added = [...added];
    return d;
  });
  touch(); return get_offer();
};

export const start_set_agent_plan = async (id: string, plan: string) => {
  setState((d) => { d.start_flow.agent_plans = { ...(d.start_flow.agent_plans ?? {}), [id]: plan }; return d; });
  touch(); return get_offer();
};
/** Add / remove an agent on the offer (Add / ✓ Added). Adding uses the workload suggested by customers/month. */
export const start_toggle_agent = async (id: string, on: boolean) => {
  setState((d) => {
    const plans = { ...(d.start_flow.agent_plans ?? {}) };
    if (on) plans[id] = plans[id] || "on_call"; else delete plans[id]; // On-Call is the default (O6 §4.2)
    d.start_flow.agent_plans = plans; return d;
  });
  touch(); return get_offer();
};
export const start_toggle_connection = async (id: string, on: boolean) => {
  setState((d) => {
    const set = new Set(d.start_flow.connections ?? []);
    if (on) set.add(id); else set.delete(id);
    d.start_flow.connections = [...set]; return d;
  });
  touch(); return get_offer();
};
export const start_add_custom_connection = async (name: string) => {
  setState((d) => { const n = name.trim(); if (n) d.start_flow.custom_connections = [...new Set([...(d.start_flow.custom_connections ?? []), n])]; return d; });
  touch(); return get_offer();
};
export const start_remove_custom_connection = async (name: string) => {
  setState((d) => { d.start_flow.custom_connections = (d.start_flow.custom_connections ?? []).filter((x) => x !== name); return d; });
  touch(); return get_offer();
};
export const start_set_old_data = async (val: "yes" | "no") => {
  setState((d) => { d.start_flow.old_data = val; if (val === "yes" && !(d.start_flow.old_data_sources?.length)) d.start_flow.old_data_sources = [{ id: uid("src"), type: "spreadsheet" }]; return d; });
  touch(); return get_offer();
};
export const start_add_source = async () => {
  setState((d) => { d.start_flow.old_data_sources = [...(d.start_flow.old_data_sources ?? []), { id: uid("src"), type: "spreadsheet" }]; return d; });
  touch(); return get_offer();
};
export const start_update_source = async (id: string, patch: Partial<DataSource>) => {
  setState((d) => { d.start_flow.old_data_sources = (d.start_flow.old_data_sources ?? []).map((s) => s.id === id ? { ...s, ...patch } : s); return d; });
  touch(); return get_offer();
};
export const start_remove_source = async (id: string) => {
  setState((d) => { d.start_flow.old_data_sources = (d.start_flow.old_data_sources ?? []).filter((s) => s.id !== id); return d; });
  touch(); return get_offer();
};
export const start_set_team_option = async (opt: "none" | "starter" | "consultation") => {
  setState((d) => { d.start_flow.team_option = opt; return d; });
  touch(); return get_offer();
};
export const start_save_offer = async () => {
  setState((d) => { d.start_flow.saved = true; return d; }); touch(); return get_offer();
};

// ── Account + verification ───────────────────────────────────────────────────
export const start_create_account = async (account: StartAccount, method: "email" | "google" = "email") => {
  setState((d) => {
    d.start_flow.account = account;
    d.start_flow.account_method = method;
    d.start_flow.offer_id = `OF-2026-0142`;
    // Google confirms the email → no code; the 200 trial coins are added silently (shown in Billing → Coins, O6 §1.1).
    // O14 — never touch the demo wallet here; the 200 trial coins are set on the client snapshot at start_pay.
    if (method === "google") { d.start_flow.verified = true; d.start_flow.welcome_seen = false; d.start_flow.step = 5; }
    return d;
  });
  touch(); return get_start_flow();
};
/** The prototype accepts any 6 digits; Prototype controls shows "the code" as 481902. */
export const START_VERIFY_CODE = "481902";
export const start_verify = async (code: string) => {
  if (!/^\d{6}$/.test(code)) return ok({ ok: false });
  setState((d) => { d.start_flow.verified = true; d.start_flow.welcome_seen = false; d.start_flow.step = 5; return d; });
  touch(); return ok({ ok: true });
};

// ── Payment → finalize into the workspace (§8.1) ─────────────────────────────
const nextInvoiceNo = (d: StoreState) => {
  const max = Math.max(11, ...d.invoices.map((i) => { const m = /^INV-2026-(\d+)$/.exec(i.id); return m ? Number(m[1]) : 0; }));
  return `INV-2026-${String(max + 1).padStart(3, "0")}`;
};

export const start_pay = async (card?: { brand?: string; last4?: string }) => {
  const base = getState();
  const offer = buildOffer(base);
  const paidAt = base.config.now;
  const brand = card?.brand && card.brand !== "unknown" ? card.brand : "visa";
  const last4 = card?.last4 || "4242";
  const receiptNo = `RC-2026-${(base.start_flow.offer_id ?? "OF-2026-0142").split("-").pop()}`;
  let invoiceId = "";
  // O14 — provision the NEW CLIENT workspace as its OWN snapshot, cloned from the demo seed. The demo is never
  // deleted or overwritten; "Workspace data" (Prototype controls) switches which one the portal reads.
  provisionClient((d) => {
    d.implementation = freshImpl();  // a brand-new client starts implementation from the first module
    d.team_hours = { bought: 0, used: 0 };  // I10 — a new client has 0 team hours and no sessions
    d.sessions = [];
    const a = d.start_flow.answers; const tier = offer.tier;
    const code = (a.country ?? "SA").toUpperCase();
    const countryName = countryByCode(code)?.name ?? "Saudi Arabia";
    const city = a.city;
    const onItems = offer.items.filter((i) => i.on);
    // 1 — identity
    const ind = industryByKey(a.industry);
    d.subscription.client = {
      ...d.subscription.client,
      name: { ar: a.company_name ?? d.subscription.client.name.ar, en: a.company_name ?? d.subscription.client.name.en },
      country: { ar: countryName, en: countryName }, industry: ind?.name ?? d.subscription.client.industry,
      city: city ? { ar: city, en: city } : d.subscription.client.city,
      logo: a.logo ?? d.subscription.client.logo,
      source: "SolvFast HQ", users: a.users ?? d.subscription.client.users,
    };
    d.subscription.tier = tier;
    d.subscription.cycle = offer.billing === "yearly" ? "annual" : "monthly";
    d.subscription.system.users_count = a.users ?? d.subscription.system.users_count;
    // 2 — plan: subscribe ONLY the chosen packages; rebuild the apps pay-lines
    d.marketplace.forEach((m) => { m.subscribed = onItems.some((i) => i.id === m.id); });
    d.subscription.pay_lines = [
      ...onItems.map((i) => ({ key: i.id, what: i.name, explanation: i.name, amount: i.monthly, status: "active", kind: "apps" as const })),
      // an agents line (amount recomputed by computePayLines from the hired agents); absent if none hired
      ...(offer.agents.length ? [{ key: "agents", what: { ar: "وكلاء الذكاء الاصطناعي", en: "AI agents" }, explanation: { ar: "الوكلاء المفعّلون", en: "Active agents" }, amount: offer.agents_month, status: "active", kind: "agents" as const }] : []),
    ];
    // 2b — AI agents: hire only the added ones (others not on the team); the Plan "agents" line derives from this
    const hiredIds = offer.agents.map((x) => x.id);
    d.agents.forEach((ag: Agent) => {
      if (hiredIds.includes(ag.id)) {
        const oa = offer.agents.find((x) => x.id === ag.id)!;
        ag.is_hired = true; ag.hired_plan_key = oa.plan; ag.status = "active";
        ag.reports_to = ag.reports_to ?? "huda"; ag.cycle_allowance = oa.credits; ag.credits_used = 0; ag.usage_daily = [];
        ag.plan_from_renewal = undefined; ag.leaving_on = undefined;
      } else { ag.is_hired = false; ag.status = undefined; ag.hired_plan_key = undefined; }
    });
    // 3 — payments: today's one-time lines are Paid. A brand-new client has no prior invoices.
    d.invoices = [];
    const method = "•••• " + d.subscription.card.last4;
    const payLine = (period: Loc, amount: number) => { if (amount <= 0) return; d.invoices.unshift({ id: nextInvoiceNo(d), type: "installation", period, date: d.config.today, amount: round(amount * (1 + offer.vat_rate)), status: "paid", receipt: `R-2026-${Math.floor(1000 + Math.random() * 9000)}`, paid_on: d.config.today, method }); };
    const id = nextInvoiceNo(d);
    d.invoices.unshift({ id, type: "implementation", period: { ar: "رصيد التنفيذ", en: "Implementation credit" }, date: d.config.today, amount: round(offer.setup_price * (1 + offer.vat_rate)), status: "paid", receipt: `R-2026-${Math.floor(1000 + Math.random() * 9000)}`, paid_on: d.config.today, method });
    void payLine;
    // 4 — implementation items generated from the purchase (setup · apps · agents · each source · each system · go live)
    const ns = () => ["ns", "ns", "ns", "ns"] as ("ns" | "ip" | "done")[];
    const implItems: typeof d.impl_items = [
      { id: "ii-company", name: { ar: "إعداد الشركة", en: "Company setup" }, type: "setup", icon: "Building2", phases: ns() },
      ...onItems.flatMap((it) => it.apps.length ? it.apps.map((ap) => ({ id: `ii-${ap.id}`, name: ap.name, type: "app" as const, logo_key: ap.logo_key, phases: ns() })) : [{ id: `ii-${it.id}`, name: it.name, type: "app" as const, logo_key: it.logo_key, phases: ns() }]),
      ...offer.agents.map((ag) => ({ id: `ii-${ag.id}`, name: ag.name, type: "setup" as const, icon: "Building2", phases: ns() })),
      ...offer.sources.map((s, i) => ({ id: `ii-src-${i}`, name: s.label, type: "legacy" as const, icon: "Database", phases: ns() })),
      ...offer.connections.map((c) => ({ id: `ii-${c.id}`, name: { ar: c.name, en: c.name }, type: "integration" as const, mark_id: c.mark || undefined, phases: ns() })),
      { id: "ii-golive", name: { ar: "الإطلاق", en: "Go live" }, type: "golive", icon: "Rocket", phases: ns() },
    ];
    d.impl_items = implItems;
    d.impl_steps = implItems.map((it) => ({ key: it.id.replace(/^ii-/, ""), name: it.name, status: "not_started", what_we_setup: [] }));
    // 5 — a brand-new client: empty projects, support and logs; coins = 200 trial + the setup credit
    d.apps = []; d.build_requests = []; d.support_requests = []; d.agent_logs = []; d.transactions = []; d.ledger = [];
    d.copilots.forEach((c) => (c.bought = { standard: 0, premium: 0 }));
    d.wallet.monthly_grant = 0; d.wallet.topup_coins_added = 200 + offer.setup_coins; // 200 trial + setup credit coins
    d.subscription.counters = { ...d.subscription.counters, impl_hours_used: 0, impl_hours_total: 0, ai_credits_used: 0, open_tickets: 0, sessions_remaining: d.subscription.counters.sessions_total };
    d.subscription.onetime_fees = [{ key: "implementation", label: { ar: "رصيد الإعداد", en: "Setup credit" }, explanation: { ar: "إعداد تطبيقاتك مع وكلاء سِوار", en: "Setting up your apps with Sewar's agents" }, total: offer.setup_price, paid: offer.setup_price, status: "paid" }];
    invoiceId = id;
    d.start_flow.paid = true; d.start_flow.invoice_id = id; d.start_flow.step = 6;
    d.start_flow.receipt_no = receiptNo; d.start_flow.paid_at = paidAt; d.start_flow.card_brand = brand; d.start_flow.card_last4 = last4;
    return d;
  });
  // Mark the ACTIVE store's onboarding flow as paid so the welcome/receipt screens render — without touching the
  // demo's records (only the onboarding scratch fields change).
  setState((d) => {
    d.start_flow.paid = true; d.start_flow.step = 6; d.start_flow.invoice_id = invoiceId;
    d.start_flow.receipt_no = receiptNo; d.start_flow.paid_at = paidAt; d.start_flow.card_brand = brand; d.start_flow.card_last4 = last4;
    return d;
  });
  touch(); return ok({ invoice_id: invoiceId });
};

// ── Prototype controls ───────────────────────────────────────────────────────
const RIHLAT: Record<number, Partial<StartFlowAnswers>> = {
  // country stored as the geo ISO code (uppercase). O6: no customers/logo/challenges.
  1: { company_name: "Rihlat Travel", industry: "travel", country: "SA", city: "Riyadh", users: 12 },
  2: { want_agents: "yes" },
};
export const start_fill_rihlat = async (step: number) => {
  setState((d) => {
    d.start_flow.answers = { ...d.start_flow.answers, ...(RIHLAT[step] ?? {}) };
    const done = new Set(d.start_flow.answers.done ?? []);
    ["company", "location", "users"].forEach((x) => done.add(x));
    if (step >= 2) {
      ["solution", "agents_intro", "agents_choose"].forEach((x) => done.add(x));
      d.start_flow.billing = d.start_flow.billing ?? "yearly";
      d.start_flow.agent_plans = { "agent-customer-service": "on_call", "agent-sales": "on_call" };
    }
    d.start_flow.answers.done = [...done];
    return d;
  });
  touch(); return get_start_flow();
};
export const start_reset = async () => {
  setState((d) => { d.start_flow = { step: 1, answers: {} }; return d; });
  touch(); return get_start_flow();
};
