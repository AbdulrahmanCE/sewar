/**
 * Sewar mock API — every function is named + shaped per .bildfast/architecture.md (`sewar.api.<fn>`).
 * Frontend phase: these run as async store reducers over src/lib/store.ts. Backend phase swaps the bodies for
 * `callMethod("<fn>", args)` with the SAME names/shapes, so pages don't change. Pages read via React Query
 * (queryKey = [fn, ...args]); mutations call `touch()` → queryClient.invalidateQueries() so every page recomputes.
 */
import { queryClient } from "@/lib/queryClient";
import { getState, setState } from "@/lib/store";
import {
  computePayLines, monthlyTotal, usedThisMonth, coinsAvailable, outstanding, onetimeTotals,
  estimateCoins, capFor, agentPlanPrice, agentAllowance, elapsedFraction, classifyRisk,
} from "@/lib/derive";
import { IMPL_RATE_SAR, prorate, prorateCredits, prorateAgent, prorateAgentCredits, tierHours, packagesAppsMonthly, DAYS_LEFT } from "@/lib/billing";
import { AGENT_AVATAR } from "@/lib/agents";
import { appLocation } from "@/lib/appLocation";
import { PHASES as ITEM_PHASES, itemStatus, type ImplItemType } from "@/lib/implementation";
import { planSequence, planApp, planStep } from "@/lib/implementation/plan";
import { freshImpl } from "@/lib/implementation/state";
import { DRAFT_SEEDS, isDataModule } from "@/lib/implementation/drafts";
import type { Phase1Answers } from "@/data/implPhase1";
import { teamHoursPrice } from "@/lib/onboarding/pricing";
import { connectorByKey } from "@/lib/implementation/connectors";
import type { StoreState, Loc, ProjectSettings, ImplSource, ImplPaidItem, ImplRecord } from "@/data/types";

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
const L = (ar: string, en: string): Loc => ({ ar, en });
const addDays = (date: string, n: number) => { const d = new Date(date + "T00:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
/** The next sequential invoice number, INV-2026-NNN in order of issue (S1 §0 — no random codes). */
const nextInvoiceNo = (d: StoreState) => {
  const max = Math.max(11, ...d.invoices.map((i) => { const m = /^INV-2026-(\d+)$/.exec(i.id); return m ? Number(m[1]) : 0; }));
  return `INV-2026-${String(max + 1).padStart(3, "0")}`;
};
const receiptNo = () => `R-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
/** The prototype's "now" — always config.now (S6: dates never read from the device clock). */
const nowStr = () => getState().config.now;
const touch = () => queryClient.invalidateQueries();
async function ok<T>(v: T): Promise<T> { return v; }

// ===== Bootstrap =====
export const get_bootstrap = () => ok({ config: getState().config, seed: getState() });

// ===== Subscription / billing / money =====
export const get_subscription = () => {
  const s = getState();
  return ok({ subscription: s.subscription, pay_lines: computePayLines(s), monthly_total: monthlyTotal(s), onetime: onetimeTotals(s), wallet_available: coinsAvailable(s) });
};
// ===== Billing settings (saved cards · company · invoice recipients) =====
// ===== Brand kit (B8 §8) =====
export const get_brand_kit = () => ok(getState().brand_kit);
export const set_brand_kit = async (patch: Partial<StoreState["brand_kit"]>) => { setState((d) => { d.brand_kit = { ...d.brand_kit, ...patch }; return d; }); touch(); return ok(getState().brand_kit); };

export const get_billing_settings = () => {
  const s = getState();
  const active = s.subscription.pay_lines.some((l) => l.status === "active");
  return ok({ ...s.billing_settings, subscription_active: active });
};
export const bs_make_default = async (card_id: string) => { setState((d) => { d.billing_settings.cards.forEach((c) => { c.is_default = c.id === card_id; }); return d; }); touch(); return ok({}); };
export const bs_remove_card = async (card_id: string) => {
  setState((d) => {
    const c = d.billing_settings.cards.find((x) => x.id === card_id);
    const active = d.subscription.pay_lines.some((l) => l.status === "active");
    if (!c || (c.is_default && active)) return d;  // the default card can't be removed while a subscription is active
    d.billing_settings.cards = d.billing_settings.cards.filter((x) => x.id !== card_id);
    return d;
  });
  touch(); return ok({});
};
export const bs_add_card = async (card: { brand: string; last4: string; exp: string; bank: string }) => {
  setState((d) => { d.billing_settings.cards.push({ id: uid("card"), is_default: false, ...card }); return d; });
  touch(); return ok({});
};
export const bs_update_company = async (company: StoreState["billing_settings"]["company"]) => { setState((d) => { d.billing_settings.company = { ...company }; return d; }); touch(); return ok({}); };
export const bs_add_recipient = async (email: string) => { setState((d) => { if (email && !d.billing_settings.invoice_recipients.includes(email)) d.billing_settings.invoice_recipients.push(email); return d; }); touch(); return ok({}); };
export const bs_remove_recipient = async (email: string) => { setState((d) => { if (d.billing_settings.invoice_recipients.length > 1) d.billing_settings.invoice_recipients = d.billing_settings.invoice_recipients.filter((e) => e !== email); return d; }); touch(); return ok({}); };
export const bs_update_company_full = async (company: Partial<StoreState["billing_settings"]["company"]>) => { setState((d) => { d.billing_settings.company = { ...d.billing_settings.company, ...company }; return d; }); touch(); return ok({}); };

// ===== Account settings (profile · notifications · security) =====
export const get_settings = () => ok({ ...getState().settings, company: getState().billing_settings.company });
export const set_profile = async (profile: Partial<StoreState["settings"]["profile"]>) => { setState((d) => { d.settings.profile = { ...d.settings.profile, ...profile }; return d; }); touch(); return ok({}); };
export const set_notifications = async (n: StoreState["settings"]["notifications"]) => { setState((d) => { d.settings.notifications = n; return d; }); touch(); return ok({}); };
export const set_security = async (sec: Partial<StoreState["settings"]["security"]>) => { setState((d) => { d.settings.security = { ...d.settings.security, ...sec }; return d; }); touch(); return ok({}); };
export const sec_sign_out_session = async (id: string) => { setState((d) => { d.settings.security.sessions = d.settings.security.sessions.filter((s) => s.id !== id || s.current); return d; }); touch(); return ok({}); };
export const sec_sign_out_others = async () => { setState((d) => { d.settings.security.sessions = d.settings.security.sessions.filter((s) => s.current); return d; }); touch(); return ok({}); };

export const get_what_you_pay_for = () => {
  const s = getState();
  return ok({
    monthly: computePayLines(s), monthly_total: monthlyTotal(s),
    once: s.subscription.onetime_fees, once_totals: onetimeTotals(s),
    when_you_ask: [
      { label: { ar: "شحن الكوينات — بالسعر الظاهر في الكوينات.", en: "Coin top-ups — at the price shown in Coins." } as Loc },
      { label: { ar: "ساعات الخبير — 180 ر.س للساعة، باعتمادك قبل البدء.", en: "Expert hours — SAR 180 an hour, approved by you before work starts." } as Loc },
    ],
  });
};
export const get_invoices = () => {
  const s = getState();
  const paid = s.invoices.filter((i) => i.type === "subscription" && i.status === "paid").length;
  return ok({
    invoices: s.invoices, monthly_amount: monthlyTotal(s), outstanding: outstanding(s),
    installments: { remaining_months: s.subscription.term_months - paid, total_paid: paid * monthlyTotal(s), remaining_amount: (s.subscription.term_months - paid) * monthlyTotal(s), index: paid, of: s.subscription.term_months },
    onetime_fees: s.subscription.onetime_fees, onetime_totals: onetimeTotals(s),
  });
};
export const pay_invoice = async (invoice_id: string) => {
  const rcpt = receiptNo();
  setState((d) => { const i = d.invoices.find((x) => x.id === invoice_id); if (i) { i.status = "paid"; i.receipt = rcpt; i.paid_on = d.config.today; i.method = "•••• " + d.subscription.card.last4; } return d; });
  touch(); return ok({ outstanding: outstanding(getState()), receipt: rcpt });
};
export const pay_all_due = async () => { setState((d) => { d.invoices.forEach((i) => { if (i.status === "due") i.status = "paid"; }); return d; }); touch(); return ok({ outstanding: 0 }); };
export const get_billing = () => {
  const s = getState().subscription;
  return ok({ cycle: s.cycle, auto_renew: s.auto_renew, card: s.card, next_billing: s.next_billing, cancel_date: (s as { cancel_date?: string }).cancel_date });
};
export const change_billing_cycle = async (cycle: string) => { setState((d) => { d.subscription.cycle = cycle; return d; }); touch(); return ok({}); };
export const update_payment_method = async (last4: string, exp: string) => { setState((d) => { d.subscription.card = { last4, exp }; return d; }); touch(); return ok({}); };
export const toggle_auto_renew = async () => { setState((d) => { d.subscription.auto_renew = !d.subscription.auto_renew; return d; }); touch(); return ok({ auto_renew: getState().subscription.auto_renew }); };
export const cancel_subscription = async (_reason: string, _comment: string) => { setState((d) => { (d.subscription as { cancel_date?: string }).cancel_date = "2027-08-31"; d.subscription.auto_renew = false; return d; }); touch(); return ok({ cancel_date: "2027-08-31" }); };
export const keep_subscription = async () => { setState((d) => { delete (d.subscription as { cancel_date?: string }).cancel_date; d.subscription.auto_renew = true; return d; }); touch(); return ok({}); };

// ===== Coins =====
export const get_coin_wallet = () => {
  const s = getState();
  return ok({ available: coinsAvailable(s), used_this_month: usedThisMonth(s), monthly_grant: s.wallet.monthly_grant, next_grant: s.wallet.next_grant, next_grant_date: s.wallet.next_grant_date, package_key: s.wallet.package_key, package_key_next: s.wallet.package_key_next, package_from_date: s.wallet.package_from_date });
};
export const list_coin_ledger = () => ok({ rows: getState().ledger, total: usedThisMonth(getState()) });
export const list_topups = () => ok({ packages: getState().config.topup_packages });
export const buy_topup = async (coins: number, price: number) => {
  const rcpt = receiptNo();
  setState((d) => {
    d.wallet.topup_coins_added += coins;
    d.invoices.unshift({ id: nextInvoiceNo(d), type: "topup", period: { ar: `شحن ${coins} كوين`, en: `Top-up ${coins} coins` }, date: d.config.today, amount: price, status: "paid", receipt: rcpt, paid_on: d.config.today, method: "•••• " + d.subscription.card.last4 });
    return d;
  });
  touch(); const s = getState();
  return ok({ available: coinsAvailable(s), receipt: rcpt });
};
/** Change tier (R3 §1.6). Upgrade: applies now, reprices the apps lines, adds a Paid proration invoice.
 *  Downgrade: schedules the tier for the next billing date (a strip + Undo on Plan). */
export const change_tier = async (tier: number, direction: "upgrade" | "downgrade") => {
  const rcpt = receiptNo();
  const FACT = [1.0, 1.5, 2.2, 3.2, 4.8, 7.0]; const SERVEFAST = [145, 218, 319, 464, 696, 1015];
  const sf = Math.round(SERVEFAST[tier - 1] * 4.5 * 100) / 100, sada = Math.round(120 * FACT[tier - 1] * 4.5 * 100) / 100, quo = Math.round(15 * FACT[tier - 1] * 4.5 * 100) / 100;
  setState((d) => {
    if (direction === "downgrade") { d.subscription.scheduled_tier = tier; return d; }
    const from = d.subscription.tier;
    d.subscription.tier = tier;
    d.subscription.pay_lines.forEach((l) => {
      if (l.key === "servefast") { l.amount = sf; l.what = { ar: `ServeFast — الفئة ${tier}`, en: `ServeFast, Tier ${tier}` }; }
      if (l.key === "sada") { l.amount = sada; l.what = { ar: `صدى — الفئة ${tier}`, en: `Sada, Tier ${tier}` }; }
      if (l.key === "quotation") l.amount = quo;
    });
    // Extra implementation hours at the higher tier (billed now) + the prorated packages difference for this cycle.
    const extraHours = Math.max(0, tierHours(tier) - tierHours(from));
    const implFee = extraHours * IMPL_RATE_SAR;
    const proration = prorate(packagesAppsMonthly(tier) - packagesAppsMonthly(from));
    d.subscription.counters.impl_hours_total = tierHours(tier);
    const fee = d.subscription.onetime_fees.find((f) => f.key === "implementation");
    if (fee && implFee > 0) { fee.total += implFee; const h = tierHours(tier); fee.label = { ar: `رسوم التنفيذ — ${h} ساعة`, en: `Implementation fees — ${h} hours` }; }
    d.invoices.unshift({ id: nextInvoiceNo(d), type: "subscription", period: { ar: `ترقية إلى الفئة ${tier}`, en: `Upgrade to Tier ${tier}` }, date: d.config.today, amount: Math.round((implFee + proration) * 100) / 100, status: "paid", receipt: rcpt, paid_on: d.config.today, method: "•••• " + d.subscription.card.last4 });
    return d;
  });
  touch(); return ok({ tier, receipt: rcpt });
};
export const undo_tier_change = async () => { setState((d) => { delete d.subscription.scheduled_tier; return d; }); touch(); return ok({}); };
/** Add a package/app to the plan (S1 §5.3) — pay the implementation fee NOW; the monthly line appears at go-live. */
export const add_to_plan = async (item_id: string, _monthly: number, name: { ar: string; en: string }, fee: number, pay_mode: "now" | "next_invoice" = "now") => {
  const rcpt = receiptNo();
  setState((d) => {
    const m = d.marketplace.find((x) => x.id === item_id); if (m) m.subscribed = true;
    if (fee > 0) {
      // Pay now → a paid installation invoice; "Add to my next invoice" → a due one dated the next billing run.
      const onNext = pay_mode === "next_invoice";
      d.invoices.unshift({ id: nextInvoiceNo(d), type: "installation", period: { ar: `تنفيذ ${name.ar}`, en: `${name.en} implementation` }, date: onNext ? d.subscription.next_billing : d.config.today, amount: fee, status: onNext ? "due" : "paid", ...(onNext ? {} : { receipt: rcpt, paid_on: d.config.today, method: "•••• " + d.subscription.card.last4 }) });
    }
    // Appears in "What's in your plan" (Under implementation) and adds a step to Implementation (R3 §1.5).
    const dlId = `dl-${item_id}`;
    const isAddon = m?.group === "addon";
    const phases = ["initial_setup", "data_migration", "configuration", "testing", "training", "go_live"].map((k, i) => ({ phase_key: k, status: i === 0 ? "in_progress" : "not_started" }));
    if (!d.delivery.some((x) => x.id === dlId)) d.delivery.push({ id: dlId, name, kind: isAddon ? "addon" : "app", status: "under_implementation", phases, logo_key: m?.logo_key });
    if (isAddon) {
      const host = d.packages.find((p) => p.id === "pkg-servefast") ?? d.packages[0];
      if (host && !host.addons.includes(dlId)) host.addons.push(dlId);
    } else if (!d.packages.some((p) => p.id === `pkg-${item_id}`)) {
      const cat = m?.group === "industry" ? { ar: "قطاعي", en: "Industry" } : { ar: "تكميلي", en: "Complementary" };
      d.packages.push({ id: `pkg-${item_id}`, name, category: cat, logo_key: m?.logo_key, core: [dlId], addons: [] });
    }
    if (!d.impl_steps.some((st) => st.key === item_id)) d.impl_steps.push({ key: item_id, name, status: "not_started", what_we_setup: [] });
    return d;
  });
  touch(); return ok({ receipt: rcpt });
};
/** Change the Sewar coin package (S1 §3). Upgrade applies now (prorated difference + prorated coins); downgrade schedules. */
export const change_sewar_package = async (package_key: string, direction: "upgrade" | "downgrade") => {
  const rcpt = receiptNo();
  setState((d) => {
    if (direction === "downgrade") { d.wallet.package_key_next = package_key; d.wallet.package_from_date = d.subscription.next_billing; return d; }
    const pkgs = d.config.coin_packages;
    const from = pkgs.find((p) => p.key === d.wallet.package_key); const to = pkgs.find((p) => p.key === package_key);
    if (!from || !to) return d;
    delete d.wallet.package_key_next; delete d.wallet.package_from_date;
    d.wallet.package_key = package_key; d.wallet.monthly_grant = to.coins;
    d.wallet.topup_coins_added += prorateCredits(to.coins - from.coins);
    d.subscription.pay_lines.forEach((l) => { if (l.kind === "sewar") l.amount = to.price; });
    d.invoices.unshift({ id: nextInvoiceNo(d), type: "subscription", period: { ar: "ترقية باقة سِوار", en: "Sewar package upgrade" }, date: d.config.today, amount: prorate(to.price - from.price), status: "paid", receipt: rcpt, paid_on: d.config.today, method: "•••• " + d.subscription.card.last4 });
    return d;
  });
  touch(); return ok({ receipt: rcpt });
};
export const undo_package_change = async () => {
  setState((d) => { delete d.wallet.package_key_next; delete d.wallet.package_from_date; return d; });
  touch(); return ok({});
};

// ===== Server / backups / my site =====
export const get_server = () => ok({ server: getState().subscription.server });
export const get_backups = () => {
  // Flip any manual backup that has been "in progress" for >3s to done.
  setState((d) => { d.backups.forEach((b) => { if (b.in_progress && elapsedFraction(b.started_at, 3000) >= 1) { b.in_progress = false; } }); return d; });
  return ok({ backups: getState().backups, manual_left_today: getState().manual_left_today });
};
/** Back up now (S2 §1.3) — one extra full backup, started by the client (On request). No type choice. */
export const backup_now = async () => {
  const b = { id: uid("bk"), datetime: nowStr(), size: "2.4 GB", kind: "manual" as const, by: "Zeina Mohamed", in_progress: true, started_at: new Date().toISOString() };
  setState((d) => { d.backups.unshift(b); d.manual_left_today = Math.max(0, d.manual_left_today - 1); return d; });
  touch(); return ok({ backup: b, manual_left_today: getState().manual_left_today });
};
/** The server's daily automatic backup (Prototype control) — runs at 03:00, started by no one. */
export const run_daily_backup = async () => {
  const b = { id: uid("bk"), datetime: `${getState().config.today} 03:00`, size: "2.3 GB", kind: "automatic" as const };
  setState((d) => { d.backups.unshift(b); return d; });
  touch(); return ok({ backup: b });
};
export const get_my_site = () => {
  const s = getState().subscription;
  const addresses = [{ domain: s.system.address, kind: "main", status: "active" }];
  if (s.custom_domain.status !== "none") addresses.push({ domain: s.custom_domain.domain, kind: "custom", status: s.custom_domain.status });
  return ok({ system: s.system, custom_domain: s.custom_domain, addresses });
};
export const set_password = async (_new: string, _confirm: string) => {
  setState((d) => { d.subscription.system.password_set = true; return d; });
  touch(); return ok({ password_set: true });
};
export const connect_domain = async (domain: string) => {
  setState((d) => { d.subscription.custom_domain.domain = domain; d.subscription.custom_domain.status = "waiting_dns"; return d; });
  touch(); return ok({ custom_domain: getState().subscription.custom_domain });
};
export const remove_domain = async () => {
  setState((d) => { d.subscription.custom_domain.status = "none"; d.subscription.custom_domain.domain = ""; return d; });
  touch(); return ok({ custom_domain: getState().subscription.custom_domain });
};
export const refresh_domains = async () => {
  setState((d) => { if (d.subscription.custom_domain.status === "waiting_dns") d.subscription.custom_domain.status = "active"; return d; });
  touch(); return ok({ custom_domain: getState().subscription.custom_domain });
};

// ===== Per-project domains (S6 §2.3) — a separate record from the system's My Site domain =====
const projDomain = (app_id: string) => getState().project_settings.find((p) => p.app_id === app_id)?.domain;
export const get_project_domain = (app_id: string) => ok({ domain: projDomain(app_id) });
export const connect_project_domain = async (app_id: string, domain: string) => {
  setState((d) => { const dm = d.project_settings.find((p) => p.app_id === app_id)?.domain; if (dm) { dm.custom_domain = domain; dm.state = "waiting_dns"; } return d; });
  touch(); return ok({ domain: projDomain(app_id) });
};
export const refresh_project_domain = async (app_id: string) => {
  setState((d) => { const dm = d.project_settings.find((p) => p.app_id === app_id)?.domain; if (dm?.state === "waiting_dns") dm.state = "active"; return d; });
  touch(); return ok({ domain: projDomain(app_id) });
};
export const remove_project_domain = async (app_id: string) => {
  setState((d) => { const dm = d.project_settings.find((p) => p.app_id === app_id)?.domain; if (dm) { dm.state = "none"; dm.custom_domain = ""; } return d; });
  touch(); return ok({ domain: projDomain(app_id) });
};

// ===== Overview / execution =====
/** One source of truth (S2 §2.1): a delivery item's status is the matching implementation item's computed status. */
const DELIVERY_STATUS: Record<string, string> = { done: "delivered", your_turn: "under_implementation", with_team: "under_implementation", not_started: "not_started" };
function deliveryStatusFromItems(s: StoreState, deliveryId: string): string | undefined {
  const it = s.impl_items.find((x) => x.id === deliveryId.replace("dl-", "ii-"));
  return it ? DELIVERY_STATUS[itemStatus(it.type as ImplItemType, it.phases)] : undefined;
}
export const get_overview = () => {
  const s = getState();
  const dlv = s.delivery.map((d) => ({ ...d, status: deliveryStatusFromItems(s, d.id) ?? d.status }));
  const byId = (id: string) => dlv.find((d) => d.id === id);
  return ok({
    client: s.subscription.client, engineer: s.subscription.engineer, account_manager: s.subscription.account_manager,
    counters: { ...s.subscription.counters, ai_credits_used: s.agents.filter((a) => a.is_hired).reduce((n, a) => n + agentUsed(a), 0) },
    coins_available: coinsAvailable(s),
    open_requests: s.support_requests.filter((r) => ["new", "in_progress", "waiting_for_you"].includes(r.status)).length,
    next_session: s.sessions.find((x) => x.is_next),
    packages: s.packages.map((p) => ({
      id: p.id, name: p.name, category: p.category, logo_key: p.logo_key,
      core: p.core.map((id) => byId(id)).filter(Boolean),
      addons: p.addons.map((id) => byId(id)).filter(Boolean),
    })),
    delivery: dlv,
    sewar_builds: s.apps.filter((a) => a.origin === "sewar"),
    server: s.subscription.server, custom_domain: s.subscription.custom_domain,
    backups: s.backups.slice(0, 3), recent_invoices: s.invoices.slice(0, 3),
    system: s.subscription.system,
    implementation: (() => {
      const items = s.impl_items.map((it) => ({ ...it, status: itemStatus(it.type as ImplItemType, it.phases) }));
      const nonInt = items.filter((i) => i.type !== "integration"); const ints = items.filter((i) => i.type === "integration");
      const total = nonInt.length + (ints.length ? 1 : 0);
      const done = nonInt.filter((i) => i.status === "done").length + (ints.length && ints.every((i) => i.status === "done") ? 1 : 0);
      const prog = obProgress(s);
      return { current: items.find((i) => i.status === "your_turn") ?? null, done_count: done, total, finished: done === total,
        answers: prog.answers, team: prog.team, all_answered: prog.all_answered };
    })(),
  });
};
export const list_sessions = () => ok({ next_session: getState().sessions.find((x) => x.is_next), history: getState().sessions.filter((x) => !x.is_next) });
/** Schedule / reschedule the next session (R2 §4) — changes it on Overview + Implementation together. */
export const schedule_session = async (date: string, time: string) => {
  setState((d) => { const s = d.sessions.find((x) => x.is_next); if (s) { s.date = date; (s as { time?: string }).time = time; } return d; });
  touch(); return ok({ date, time });
};
/** Leave feedback on a session (R2 §5) — saves the rating + comment to Session history. */
export const leave_feedback = async (session_id: string, rating: number, comment: string) => {
  setState((d) => { const s = d.sessions.find((x) => x.id === session_id); if (s) { s.rating = rating; (s as { comment?: string }).comment = comment; } return d; });
  touch(); return ok({});
};
/** Send a password-setup link to the account email (R2 §1.4). Returns the sent time. */
export const send_password_link = async () => { const at = nowStr().slice(11, 16); return ok({ email: getState().subscription.system.login_user, at }); };
export const get_impl_hours = () => { const c = getState().subscription.counters; return ok({ used: c.impl_hours_used, total: c.impl_hours_total, fee_remaining: onetimeTotals(getState()).remaining }); };
// "Sewar Builds — Development" = Sewar projects actively being built (saved draft work, or published with newer
// saved changes) — not a clean Published one and not one already In review (patch v1.2 §6.2: Supplier Contracts + Trip Feedback).
export const list_execution_items = () => ok({ items: getState().delivery, builds: getState().apps.filter((a) => a.origin === "sewar" && (a.status === "saved" || a.status === "draft" || a.status === "published_changes_saved")) });
export const get_implementer_access = () => ok(getState().access);
export const grant_implementer_access = async (until: string) => {
  setState((d) => { d.access.enabled = true; d.access.until = until; d.access.log.unshift({ datetime: nowStr(), person: d.access.person.split(" —")[0], action: { ar: "مُنح الوصول", en: "Access granted" } }); return d; });
  touch(); return ok(getState().access);
};
export const revoke_implementer_access = async () => {
  setState((d) => { d.access.enabled = false; d.access.log.unshift({ datetime: nowStr(), person: d.access.person.split(" —")[0], action: { ar: "أُلغي الوصول", en: "Access revoked" } }); return d; });
  touch(); return ok(getState().access);
};

// ===== Apps / build =====
export const list_apps = () => {
  const s = getState();
  const apps = s.apps.map((a) => {
    // "Edited…" = the later of last published and the newest version's timestamp (S6 §2.2) — never older than Versions.
    const newestVersion = s.versions.filter((v) => v.app_id === a.id).reduce<string | undefined>((max, v) => (!max || v.datetime > max ? v.datetime : max), undefined);
    const pub = a.last_published_at ? `${a.last_published_at} 00:00` : undefined;
    const last_edited = [newestVersion, pub].filter(Boolean).sort().pop();
    return { ...a, unsaved: s.build_requests.some((b) => b.app_id === a.id && b.status !== "published" && b.unsaved_changes), last_edited };
  });
  return ok({ apps });
};
export const list_published_apps = () => ok({ apps: getState().apps.filter((a) => a.status.startsWith("published")) });
export const get_sewar_builds = () => ok({ apps: getState().apps.filter((a) => a.origin === "sewar") });
export const list_cases = () => ok({ cases: getState().config.cases });
export const get_app = (app_id: string) => {
  const s = getState(); const app = s.apps.find((a) => a.id === app_id);
  return ok({ app, pages: app?.pages ?? [], entities: app?.entities ?? [], sayr_settings: app?.sayr_settings ?? [], versions: s.versions.filter((v) => v.app_id === app_id).slice(0, 5) });
};
// ===== Project card actions (U2 §1.2) =====
export const rename_app = async (app_id: string, name: string) => { setState((d) => { const a = d.apps.find((x) => x.id === app_id); if (a) a.name = { ar: name, en: name }; return d; }); touch(); return ok({}); };
export const archive_app = async (app_id: string) => { setState((d) => { const a = d.apps.find((x) => x.id === app_id); if (a) a.archived = true; return d; }); touch(); return ok({}); };
export const restore_app = async (app_id: string) => { setState((d) => { const a = d.apps.find((x) => x.id === app_id); if (a) a.archived = false; return d; }); touch(); return ok({}); };
/** Take a published project offline (B8 §6.2 / B9 §1.2) — status "offline"; Delete returns. Versions are kept. */
export const unpublish_app = async (app_id: string) => { setState((d) => { const a = d.apps.find((x) => x.id === app_id); if (a) { a.status = "offline"; } return d; }); touch(); return ok({}); };
export const delete_app = async (app_id: string) => { setState((d) => { d.apps = d.apps.filter((x) => x.id !== app_id); d.build_requests = d.build_requests.filter((b) => b.app_id !== app_id); return d; }); touch(); return ok({}); };
/** Duplicate a project (B6 §1.2) — a fresh draft copy of the app, its settings and its builder state. */
export const duplicate_app = async (app_id: string) => {
  const newId = uid("app");
  setState((d) => {
    const a = d.apps.find((x) => x.id === app_id); if (!a) return d;
    const copyName = { ar: `${a.name.ar} (نسخة)`, en: `${a.name.en} (copy)` };
    d.apps.push({ ...structuredClone(a), id: newId, name: copyName, origin: "sewar", status: "saved", version: 0, archived: false, delivered_version: undefined, last_published_at: undefined });
    const st = d.project_settings.find((p) => p.app_id === app_id);
    if (st) d.project_settings.push({ ...structuredClone(st), app_id: newId });
    const req = d.build_requests.find((b) => b.app_id === app_id);
    if (req) d.build_requests.push({ ...structuredClone(req), id: uid("br"), app_id: newId, status: "draft", unsaved_changes: false });
    return d;
  });
  touch(); return ok({ app_id: newId });
};
export const create_app = async (payload: { name_ar: string; name_en: string; audience: string; platforms: string[]; case_key: string }) => {
  const id = uid("app");
  setState((d) => {
    d.apps.push({ id, name: { ar: payload.name_ar, en: payload.name_en }, origin: "sewar", case_key: payload.case_key, audience: payload.audience as "employees", platforms: payload.platforms as ("web" | "mobile")[], status: "saved", version: 0, pages: [], entities: [], sayr_settings: [] });
    d.build_requests.push({ id: uid("br"), app_id: id, case_key: payload.case_key, status: "draft", stories: [], cap_coins: 0, consumed_coins: 0, messages: [] });
    return d;
  });
  touch(); return ok({ app_id: id });
};

// ===== B2 builder — Lovable-style conversation + preview/data =====
const BUILDER = {
  website: { pages: [L("الرئيسية", "Home"), L("الرحلات", "Trips"), L("تفاصيل الرحلة", "Trip details"), L("من نحن", "About"), L("تواصل معنا", "Contact")], entities: [{ name: L("رحلة", "Trip"), fields: ["name", "destination", "dates", "price", "photos"] }, { name: L("استفسار", "Enquiry"), fields: ["name", "phone", "trip", "message"] }], roles: [L("زائر", "Visitor")], coins: 120 },
  business_app: { pages: [L("لوحة", "Dashboard"), L("السجلات", "Records"), L("سجل جديد", "New record")], entities: [{ name: L("سجل", "Record"), fields: ["name", "owner", "stage", "created"] }], roles: [L("موظّف", "Officer"), L("مدير", "Manager")], coins: 100 },
  legacy_app: { pages: [L("لوحة", "Dashboard"), L("السجلات", "Records"), L("سجل جديد", "New record")], entities: [{ name: L("سجل", "Record"), fields: ["name", "owner", "stage", "created"] }], roles: [L("موظّف", "Officer"), L("مدير", "Manager")], coins: 100 },
  client_portal: { pages: [L("طلباتي", "My requests"), L("طلب جديد", "New request"), L("الحالة", "Status")], entities: [{ name: L("طلب", "Request"), fields: ["applicant", "type", "stage", "notes"] }], roles: [L("عميل", "Customer"), L("موظّف", "Officer")], coins: 100 },
  client_mobile: { pages: [L("الرئيسية", "Home"), L("رحلاتي", "My trips"), L("حسابي", "Profile")], entities: [{ name: L("رحلة", "Trip"), fields: ["name", "date", "status"] }], roles: [L("عميل", "Customer")], coins: 100 },
} as const;
const builderTpl = (key?: string) => BUILDER[(key as keyof typeof BUILDER)] ?? BUILDER.business_app;
const dataLine = (e: { name: Loc; fields: string[] }, lang: "ar" | "en"): Loc => ({ ar: `${e.name.ar} (${e.fields.join("، ")})`, en: `${e.name.en} (${e.fields.join(", ")})` });

/** Senaiy drafts a project description in New project (before the app exists). Mock — returns a draft. */
export const generate_project_description = async (case_key: string, prompt: string) => {
  await new Promise((r) => setTimeout(r, 1100));
  const noun = case_key === "website" ? "website" : case_key === "client_portal" ? "portal" : case_key === "client_mobile" ? "mobile app" : "app";
  const seed = prompt.trim();
  const en = seed
    ? `${seed.charAt(0).toUpperCase()}${seed.slice(1)}. Build a ${noun} that does this end to end, with the pages, data and roles set up, in both Arabic and English.`
    : `Build a ${noun} with the pages, data and roles your team needs, working in both Arabic and English, ready for your customers.`;
  const ar = seed
    ? `${seed}. ابنِ ${noun === "website" ? "موقعًا" : noun === "portal" ? "بوابة" : "تطبيقًا"} يقوم بذلك من البداية إلى النهاية، مع إعداد الصفحات والبيانات والأدوار، بالعربية والإنجليزية.`
    : `ابنِ ${noun === "website" ? "موقعًا" : noun === "portal" ? "بوابة" : "تطبيقًا"} بالصفحات والبيانات والأدوار التي يحتاجها فريقك، يعمل بالعربية والإنجليزية وجاهز لعملائك.`;
  return ok({ draft: { ar, en } });
};

/** Create a project from New project (B2 §2) — seeds the first user message + a Plan card. */
export const create_project = async (payload: { name: string; case_key: string; description: string; start_mode?: "analyse" | "scratch"; reference_urls?: string[]; design_system?: string; identity?: { logo?: string; primary?: string; secondary?: string; font?: string } }) => {
  const id = uid("app");
  setState((d) => {
    const platforms = (payload.case_key === "client_mobile" ? ["mobile"] : ["web"]) as ("web" | "mobile")[];
    const audience = (payload.case_key === "business_app" || payload.case_key === "legacy_app" ? "employees" : "customers") as "employees" | "customers";
    d.apps.push({ id, name: { ar: payload.name, en: payload.name }, origin: "sewar", case_key: payload.case_key, audience, platforms, status: "saved", version: 0, pages: [], entities: [], sayr_settings: [] });
    d.project_settings.push({ app_id: id, description: { ar: payload.description, en: payload.description }, who_uses: audience, design_system: payload.design_system,
      identity: { logo: payload.identity?.logo, colors: [payload.identity?.primary ?? "#7C3AED", payload.identity?.secondary ?? "", ""], font: payload.identity?.font }, roles: [], languages: ["ar", "en"], default_language: "en", integrations: [] });
    const desc = payload.description.trim();
    const first = interviewQuestions(d, id)[0];
    // Empty "What should it do?" → the chat simply starts by asking (B6 §2.2). Gibberish → a short clarifier.
    const nonsense = desc.length > 0 && NONSENSE(desc);
    const bmsgs = desc.length === 0
      ? [{ id: uid("bm"), role: "sewar" as const, text: first.q, chips: first.chips }]
      : [
          { id: uid("bm"), role: "user" as const, text: { ar: desc, en: desc } },
          nonsense
            ? { id: uid("bm"), role: "sewar" as const, text: { ar: "لم أفهم ما تريد بناءه. لماذا هو؟", en: "I couldn't tell what you'd like to build. What's it for?" }, chips: [{ key: "requests", label: L("لمتابعة الطلبات", "To track requests") }, { key: "contracts", label: L("لإدارة العقود", "To manage contracts") }, { key: "bookings", label: L("للحجوزات", "For bookings") }] }
            : { id: uid("bm"), role: "sewar" as const, text: first.q, chips: first.chips },
        ];
    // B12 §2.1 — "Analyse my organisation" skips the interview; the Business stage shows the analysis + proposal.
    const analyse = payload.start_mode === "analyse";
    d.build_requests.push({ id: uid("br"), app_id: id, case_key: payload.case_key, status: "draft", stories: [], cap_coins: 0, consumed_coins: 0, messages: [],
      built: false, applied: [], stage: 1, start_mode: payload.start_mode, interview_step: nonsense ? -1 : 0, iv: [], stage_dates: {}, plans: [], tests: [], speed: [], bmsgs: analyse ? [] : bmsgs });
    return d;
  });
  touch(); return ok({ app_id: id });
};

const builderReq = (d: StoreState, app_id: string) => d.build_requests.find((b) => b.app_id === app_id);
const coinsLeft = () => coinsAvailable(getState());
function pushBuilderLedger(d: StoreState, app_id: string, coins: number) {
  if (coins <= 0) return;
  const label = d.apps.find((a) => a.id === app_id)?.name ?? { ar: "بناء", en: "Build" };
  d.ledger.unshift({ id: uid("cl"), date: d.config.today, app_id, request_label: label, coins });
}

// ===== B5 — the 7-stage gated builder =====
export const BUILD_STAGES = ["business", "plan", "screens", "data", "testing", "speed", "golive"] as const;
const STAGE_COINS: Record<number, number> = { 1: 40, 2: 60, 3: 120, 4: 80, 5: 40, 6: 20 };
const msg = (role: "user" | "sewar", text: Loc, extra: Partial<import("@/data/types").BuilderMsg> = {}): import("@/data/types").BuilderMsg => ({ id: uid("bm"), role, text, ...extra });

/** The stage-1 interview (B5 §4). Chips come partly from the client's roles. */
/** Interview questions depend on the project TYPE (B6 §3) — ≤6 each, every one skippable, with chips + free text.
 * Business-app Q3 names the real record from Q2's answer (never "a record"). */
function interviewQuestions(d: StoreState, app_id: string) {
  const app = d.apps.find((a) => a.id === app_id);
  const settings = d.project_settings.find((p) => p.app_id === app_id);
  const iv = builderReq(d, app_id)?.iv ?? [];
  const skip = { key: "skip", label: L("لاحقًا", "Skip") };
  const langs = [{ key: "ar_en", label: L("العربية والإنجليزية", "Arabic and English") }, { key: "ar", label: L("العربية", "Arabic") }, { key: "en", label: L("الإنجليزية", "English") }, skip];
  const apps = [{ key: "all", label: L("كل تطبيقاتي", "All my apps") }, skip];
  const ck = app?.case_key ?? "business_app";

  if (ck === "website") return [
    { q: L("لِمَ هذا الموقع؟", "What's it for?"), chips: [{ key: "inform", label: L("للتعريف", "Inform") }, { key: "sell", label: L("للبيع", "Sell") }, { key: "bookings", label: L("لحجز المواعيد", "Take bookings") }, { key: "leads", label: L("لجمع العملاء", "Get leads") }, skip] },
    { q: L("أي صفحات؟", "Which pages?"), chips: [{ key: "use", label: L("استخدم: الرئيسية، الخدمات، من نحن، تواصل", "Use: Home, Services, About, Contact") }, { key: "change", label: L("سأحدّدها", "I'll choose") }, skip] },
    { q: L("أين تذهب نماذج التواصل؟", "Where do form submissions go?"), chips: [{ key: "crm", label: L("عملاء محتملون في CRM", "CRM leads") }, { key: "email", label: L("بريد إلكتروني", "Email") }, { key: "nowhere", label: L("لا مكان", "Nowhere") }, skip] },
    { q: L("من يحدّث المحتوى؟", "Who updates the content?"), chips: [{ key: "team", label: L("فريقك", "Your team") }, { key: "rarely", label: L("نادرًا", "Rarely") }, skip] },
    { q: L("اللغات؟", "Languages?"), chips: langs },
  ];

  if (ck === "client_portal" || ck === "client_mobile") {
    const base = [
      { q: L("من يسجّل الدخول؟", "Who signs in?"), chips: [{ key: "customers", label: L("عملاؤك", "Your customers") }, { key: "partners", label: L("شركاؤك", "Partners") }, skip] },
      { q: L("ماذا يمكنهم أن يفعلوا؟", "What can they do?"), chips: [{ key: "requests", label: L("إرسال الطلبات", "Send requests") }, { key: "track", label: L("المتابعة", "Track") }, { key: "pay", label: L("الدفع", "Pay") }, { key: "docs", label: L("تنزيل المستندات", "Download documents") }, skip] },
      { q: L("من أي من تطبيقاتك يقرأ؟", "Which of your apps does it read from?"), chips: apps },
      { q: L("ما الذي يرونه أولًا بعد الدخول؟", "What do they see first after signing in?"), chips: [{ key: "status", label: L("حالة طلباتهم", "Their request status") }, { key: "new", label: L("طلب جديد", "A new request") }, skip] },
      { q: L("اللغات؟", "Languages?"), chips: langs },
    ];
    if (ck === "client_mobile") return [
      ...base.slice(0, 3),
      { q: L("ما الذي يطلق الإشعارات؟", "What triggers notifications?"), chips: [{ key: "status", label: L("تغيّر الحالة", "A status change") }, { key: "msg", label: L("رسالة جديدة", "A new message") }, { key: "none", label: L("لا إشعارات", "None") }, skip] },
      { q: L("أندرويد أم iOS أم كلاهما؟", "Android, iOS or both?"), chips: [{ key: "both", label: L("كلاهما", "Both") }, { key: "android", label: L("أندرويد", "Android") }, { key: "ios", label: L("iOS", "iOS") }] },
      base[4],
    ];
    return base;
  }

  if (ck === "legacy_app") return [
    { q: L("رابط نظامك الحالي أو صوره", "Link to, or screenshots of, the current system"), chips: [skip] },
    { q: L("ما الذي نبقيه كما هو؟", "What to keep as is?"), chips: [{ key: "all", label: L("كل شيء", "Everything") }, { key: "some", label: L("بعضه", "Some of it") }, skip] },
    { q: L("ما الذي نغيّره؟", "What to change?"), chips: [skip] },
    { q: L("ما البيانات التي ننقلها؟ (أرفق عيّنة إن أمكن)", "What data should we bring over? (attach a sample if you can)"), chips: [{ key: "all", label: L("كل البيانات", "All data") }, { key: "open", label: L("المفتوحة فقط", "Open records only") }, skip] },
  ];

  // business_app (internal) — Q3 names the real record from Q2's answer.
  const roleChips = (settings?.open_roles ?? []).map((k) => { const r = d.config.sayr_studio_roles.find((x) => x.key === k); return { key: k, label: r?.name ?? L(k, k) }; });
  const roles = roleChips.length ? [...roleChips, skip] : [{ key: "team", label: L("فريقك", "Your team") }, { key: "customers", label: L("عملاؤك", "Your customers") }, skip];
  const RECORD: Record<string, { ar: string; en: string }> = { requests: L("الطلب", "Request"), contracts: L("العقد", "Contract"), bookings: L("الحجز", "Booking"), assets: L("الأصل", "Asset") };
  const rec = RECORD[iv[1]] ?? (iv[1] && iv[1] !== "skip" && iv[1] !== "other" ? { ar: iv[1], en: iv[1] } : L("السجل", "record"));
  return [
    { q: L("من يستخدمه؟", "Who uses it?"), chips: roles },
    { q: L("ما الذي يتابعونه (السجلات الرئيسية)؟", "What do they track (main records)?"), chips: [{ key: "requests", label: L("الطلبات", "Requests") }, { key: "contracts", label: L("العقود", "Contracts") }, { key: "bookings", label: L("الحجوزات", "Bookings") }, { key: "assets", label: L("الأصول", "Assets") }, { key: "other", label: L("شيء آخر", "Something else") }, skip] },
    { q: { ar: `ما الخطوات التي يمر بها ${rec.ar}؟`, en: `What steps does a ${rec.en} go through?` }, chips: [{ key: "use", label: L("استخدم: جديد ← مراجعة ← اعتماد ← مغلق", "Use: New → Review → Approved → Closed") }, { key: "change", label: L("سأغيّرها", "Change them") }, skip] },
    { q: L("هل يحتاج شيء إلى اعتماد؟", "Does anything need approval?"), chips: [{ key: "amount", label: L("نعم، فوق مبلغ معيّن", "Yes, above an amount") }, { key: "always", label: L("نعم، دائمًا", "Yes, always") }, { key: "no", label: L("لا", "No") }] },
    { q: L("بأي من تطبيقاتك يتّصل؟", "Which of your apps should it connect to?"), chips: apps },
    { q: L("هل من شيء يجب ألا يفعله؟", "Anything it must not do?"), chips: [{ key: "skip", label: L("لا شيء", "Nothing") }] },
  ];
}
const NONSENSE = (t: string) => { const s = t.trim(); return s.length < 6 || /^(.)\1+$/.test(s.replace(/\s/g, "")) || !/[aeiouyاوي]/i.test(s); };

/** The business analysis, written per project TYPE in proper sentences (B9 §0.4). Each type's answers mean
 *  different things (see interviewQuestions), so each has its own template — never the business-app one for all. */
function buildBiz(d: StoreState, app_id: string): import("@/data/types").BizSection[] {
  const app = d.apps.find((a) => a.id === app_id)!; const req = builderReq(d, app_id)!;
  const name = app.name; const iv = req.iv ?? [];
  const qs = interviewQuestions(d, app_id);
  // Resolve answer i to a Loc (chip label, or free text); undefined for skip/empty.
  const ans = (i: number): Loc | undefined => { const v = iv[i]; if (!v || v === "skip") return undefined; const c = qs[i]?.chips.find((x) => x.key === v); return c && c.key !== "skip" ? c.label : { ar: v, en: v }; };
  const txt = (i: number, fb: Loc): Loc => ans(i) ?? fb;
  const langLine = (l?: Loc): Loc => l ? { ar: `يصدر باللغات: ${l.ar}.`, en: `Ships in: ${l.en}.` } : { ar: "العربية والإنجليزية.", en: "Arabic and English." };
  const pages = (app.pages ?? []).map((p) => p.name);
  const ck = app.case_key ?? "business_app";

  if (ck === "website") {
    const purpose = ans(0); const forms = ans(2); const updater = ans(3);
    return [
      { heading: L("الغرض", "Purpose"), body: { ar: `${name.ar} موقع ${purpose ? `${purpose.ar}` : "تعريفي"} لعملائك وزوّارك.`, en: `${name.en} is a website ${purpose ? `to ${purpose.en.toLowerCase()}` : "to introduce you"} to your customers and visitors.` } },
      { heading: L("الصفحات", "Pages"), bullets: pages.length ? pages.map((p) => ({ ar: `${p.ar} — صفحة على الموقع.`, en: `${p.en} — a page on the site.` })) : [{ ar: "الرئيسية، الخدمات، من نحن، تواصل.", en: "Home, Services, About, Contact." }] },
      { heading: L("أين تذهب نماذج التواصل", "Where form submissions go"), body: forms ? { ar: `تصل رسائل النماذج إلى ${forms.ar}.`, en: `Form submissions go to ${forms.en.toLowerCase()}.` } : { ar: "تصل رسائل النماذج إلى بريدك.", en: "Form submissions go to your email." } },
      { heading: L("من يحدّث المحتوى", "Who updates it"), body: { ar: `يحدّث المحتوى ${(updater ?? L("فريقك", "your team")).ar} من نظامك دون نشر تقني.`, en: `${updater ? updater.en : "Your team"} updates the content from your system, with no technical publish.` } },
      { heading: L("اللغات", "Languages"), body: langLine(ans(4)) },
    ];
  }

  if (ck === "client_portal" || ck === "client_mobile") {
    const mobile = ck === "client_mobile";
    const signin = txt(0, L("عملاؤك", "your customers")); const canDo = ans(1); const readsFrom = ans(2);
    const firstOrNotif = ans(3);
    return [
      { heading: L("من يسجّل الدخول", "Who signs in"), body: { ar: `يسجّل الدخول ${signin.ar}.`, en: `${signin.en[0].toUpperCase() + signin.en.slice(1)} sign in.` } },
      { heading: L("ماذا يمكنهم أن يفعلوا", "What they can do"), body: canDo ? { ar: `يمكنهم ${canDo.ar}.`, en: `They can ${canDo.en.toLowerCase()}.` } : { ar: "يمكنهم إرسال الطلبات ومتابعتها.", en: "They can send requests and follow them." } },
      { heading: L("ما يرونه أولًا", "What they see first"), body: (!mobile && firstOrNotif) ? { ar: `بعد الدخول يرون ${firstOrNotif.ar}.`, en: `After signing in they see ${firstOrNotif.en.toLowerCase()}.` } : { ar: "بعد الدخول يرون حالة طلباتهم.", en: "After signing in they see their request status." } },
      { heading: L("من أي تطبيقاتك يقرأ", "Which of your apps it reads from"), body: { ar: `يقرأ البيانات من ${(readsFrom ?? L("تطبيقاتك", "your apps")).ar} مباشرةً عبر المنصّة.`, en: `It reads data from ${readsFrom ? readsFrom.en.toLowerCase() : "your apps"} directly through the platform.` } },
      ...(mobile ? [{ heading: L("الإشعارات", "Notifications"), body: firstOrNotif ? { ar: `يرسل إشعارًا عند ${firstOrNotif.ar}.`, en: `It sends a notification on ${firstOrNotif.en.toLowerCase()}.` } : { ar: "يرسل إشعارًا عند تغيّر حالة الطلب.", en: "It sends a notification when a request's status changes." } }] : []),
      { heading: L("اللغات", "Languages"), body: langLine(ans(mobile ? 5 : 4)) },
    ];
  }

  if (ck === "legacy_app") {
    const keep = ans(1); const change = ans(2); const data = ans(3);
    return [
      { heading: L("النظام الحالي", "The current system"), body: { ar: `${name.ar} يحلّ محلّ نظامك القديم، بالطريقة نفسها التي يعمل بها فريقك اليوم.`, en: `${name.en} replaces your current legacy system, matching the way your team already works.` } },
      { heading: L("ما نبقيه", "What to keep"), body: keep ? { ar: `نبقي ${keep.ar} كما هو.`, en: `We keep ${keep.en.toLowerCase()} as it is.` } : { ar: "نبقي ما يعمل اليوم كما هو.", en: "We keep what works today as it is." } },
      { heading: L("ما نغيّره", "What to change"), body: change ? { ar: `نحسّن ${change.ar}.`, en: `We improve ${change.en.toLowerCase()}.` } : { ar: "نحدّث الشكل والسرعة دون تغيير طريقة العمل.", en: "We modernise the look and speed without changing how it works." } },
      { heading: L("البيانات المنقولة", "The data to move"), body: data ? { ar: `ننقل ${data.ar} إلى النظام الجديد (يُسعّر ويُفحص ضمن نقل البيانات).`, en: `We move ${data.en.toLowerCase()} into the new system (priced and checked under the data move).` } : { ar: "ننقل بياناتك الحالية إلى النظام الجديد.", en: "We move your current data into the new system." } },
    ];
  }

  // business_app
  const who = txt(0, L("فريقك", "your team")); const rec = ans(1); const approval = iv[3];
  return [
    { heading: L("نظرة عامة", "Overview"), body: { ar: `${name.ar} تطبيق داخلي يستخدمه ${who.ar} لإدارة ${(rec ?? L("السجلات", "records")).ar} في مكان واحد.`, en: `${name.en} is an internal app ${who.en} use to manage ${rec ? rec.en.toLowerCase() : "records"} in one place.` } },
    { heading: L("المشكلة التي يحلّها", "The problem it solves"), body: { ar: "يستبدل الجداول المتفرّقة والبريد بمسار واحد واضح.", en: "It replaces scattered spreadsheets and email with one clear path." } },
    { heading: L("من يستخدمه", "Who uses it"), bullets: [{ ar: `${who.ar}: ينشئون ويتابعون السجلات.`, en: `${who.en}: create and follow records.` }, { ar: "المدير: يعتمد ويراجع.", en: "A manager: approves and reviews." }] },
    { heading: L("السجلات", "Records"), bullets: [{ ar: `قائمة ${(rec ?? L("السجلات", "records")).ar} مع بحث وفرز.`, en: `A list of ${rec ? rec.en.toLowerCase() : "records"} with search and sort.` }, { ar: "صفحة سجل بمراحله.", en: "A record page with its stages." }] },
    { heading: L("الرحلات", "Journeys"), steps: [{ role: L("الموظّف", "Officer"), items: [{ ar: "ينشئ سجلًا.", en: "Creates a record." }, { ar: "يرسله للاعتماد.", en: "Sends it for approval." }] }, { role: L("المدير", "Manager"), items: [{ ar: "يراجع الطلب.", en: "Reviews the request." }, { ar: "يعتمد أو يرفض.", en: "Approves or rejects." }] }] },
    { heading: L("القواعد", "Rules"), bullets: [{ ar: approval === "amount" ? "يُعتمد ما يزيد عن مبلغ معيّن من المدير." : approval === "always" ? "كل سجل يحتاج اعتمادًا." : "لا اعتماد مطلوب.", en: approval === "amount" ? "Anything above an amount needs a manager's approval." : approval === "always" ? "Every record needs approval." : "No approval required." }] },
  ];
}
function wholeAppPlan(d: StoreState, app_id: string): import("@/data/types").BuilderPlanItem {
  const app = d.apps.find((a) => a.id === app_id)!; const tpl = builderTpl(app.case_key);
  return { id: uid("pl"), title: { ar: `خطة ${app.name.ar}`, en: `${app.name.en} — the plan` }, status: "waiting", date: d.config.today, whole_app: true,
    overview: { ar: "البيانات والشاشات والقواعد لكامل التطبيق.", en: "The data, screens and rules for the whole app." },
    data: tpl.entities.map((e) => dataLine(e, "en")),
    changes: tpl.pages.map((p) => ({ ar: `شاشة: ${p.ar}`, en: `Screen: ${p.en}` })),
    rules: [{ ar: "الأدوار والصلاحيات من سَيْر ستوديو.", en: "Roles and permissions from Sayr Studio." }] };
}
function buildPreview(d: StoreState, app_id: string) {
  const app = d.apps.find((a) => a.id === app_id)!; const tpl = builderTpl(app.case_key);
  app.pages = tpl.pages.map((name) => ({ name }));
  app.entities = tpl.entities.map((e) => ({ name: e.name, fields: [...e.fields] }));
}

export const get_builder = (app_id: string) => {
  const s = getState();
  const app = s.apps.find((a) => a.id === app_id);
  const req = s.build_requests.find((b) => b.app_id === app_id);
  const settings = s.project_settings.find((p) => p.app_id === app_id);
  const tpl = builderTpl(app?.case_key);
  const stage = req?.stage ?? (((app?.pages.length ?? 0) > 0) ? 8 : 1);
  const built = (app?.pages.length ?? 0) > 0;
  // Roles for the interview / preview language — a Business/Legacy app uses its Sayr roles.
  const roleKeys = settings?.open_roles ?? [];
  const sayrRoles = roleKeys.map((k) => s.config.sayr_studio_roles.find((r) => r.key === k)?.name).filter(Boolean) as Loc[];
  const roles = (app?.case_key === "business_app" || app?.case_key === "legacy_app") && sayrRoles.length ? sayrRoles : [...tpl.roles];
  return ok({
    app, settings, messages: req?.bmsgs ?? [], start_mode: req?.start_mode,
    stage, stage_dates: req?.stage_dates ?? {}, live: stage >= 8 || app?.status === "published",
    biz: req?.biz ?? null, plans: req?.plans ?? [], tests: req?.tests ?? [], speed: req?.speed ?? [],
    built, unsaved: !!req?.unsaved_changes, coins_left: coinsAvailable(s),
    pages: app?.pages ?? [], records: app?.entities ?? [], roles,
  });
};

/** Answer one interview chip/text (B5 §4, stage 1). At the end, writes the Business analysis. */
export const builder_interview = async (app_id: string, answer: string, label?: string) => {
  setState((d) => {
    const req = builderReq(d, app_id); if (!req) return d;
    const qs = interviewQuestions(d, app_id);
    req.iv = req.iv ?? [];
    const shown = label ?? answer; // `answer` is the chip KEY (used by buildBiz); `label` is what the client sees
    req.bmsgs = [...(req.bmsgs ?? []), msg("user", { ar: shown, en: shown })];
    // After a nonsense clarifier (step -1), the reply restarts the real interview at Q1.
    if ((req.interview_step ?? 0) < 0) { req.interview_step = 0; req.bmsgs.push(msg("sewar", qs[0].q, { chips: qs[0].chips })); return d; }
    req.iv.push(answer);
    const step = (req.interview_step ?? 0) + 1;
    req.interview_step = step;
    if (step < qs.length) {
      const nq = qs[step];
      req.bmsgs.push(msg("sewar", nq.q, { chips: nq.chips }));
    } else {
      // Interview done → write the analysis, open stage 1's gate.
      req.biz = buildBiz(d, app_id);
      pushBuilderLedger(d, app_id, STAGE_COINS[1]);
      req.bmsgs.push(msg("sewar", { ar: "كتبت تحليل الأعمال. راجعه في تبويب الأعمال، ثم اعتمد المرحلة.", en: "I've written the business analysis. Review it in the Business tab, then approve the stage." }, { coins: STAGE_COINS[1] }));
    }
    return d;
  });
  touch(); return get_builder(app_id);
};

/** B12 §2.1/§2.3 — "Looks good" on the analyse proposal writes the Business document from the proposed pages,
 *  so the Business tab shows it and the normal Approve flow continues. */
export const builder_analyse_build = async (app_id: string, bullets: string[]) => {
  setState((d) => {
    const req = builderReq(d, app_id); if (!req) return d;
    const app = d.apps.find((a) => a.id === app_id);
    const name = app ? app.name.en : "";
    req.biz = [
      { heading: { ar: "نظرة عامة", en: "Overview" }, body: { ar: `موقع تعريفي لـ ${name} مبنيّ من تحليل مؤسستك.`, en: `A public website for ${name}, built from analysing your organisation.` } },
      { heading: { ar: "الصفحات", en: "Pages" }, bullets: bullets.map((s) => ({ ar: s, en: s })) },
    ];
    req.interview_step = bullets.length;  // interview no longer applies
    req.bmsgs = [...(req.bmsgs ?? []), msg("sewar", { ar: "كتبت تحليل الأعمال من اقتراحي. راجعه في تبويب الأعمال، ثم اعتمد المرحلة.", en: "I've written the business analysis from my proposal. Review it in the Business tab, then approve the stage." })];
    return d;
  });
  touch(); return get_builder(app_id);
};

/** Approve & continue a stage (B5 §3.1) — pass it, post the card, start the next stage's work. */
export const builder_approve_stage = async (app_id: string) => {
  setState((d) => {
    const app = d.apps.find((a) => a.id === app_id); const req = builderReq(d, app_id); if (!app || !req) return d;
    const stage = req.stage ?? 1;
    // B9 §0.2 — there are only 7 stages. Stop at 7 ("ready to publish"); only Publish moves it on. And never
    // post a second "Stage N passed" for the same N (a double-click during the build animation used to run past 7).
    if (stage >= 7) return d;
    if ((req.bmsgs ?? []).some((m) => m.card === "stage_passed" && m.stage === stage)) return d;
    req.stage_dates = { ...(req.stage_dates ?? {}), [stage]: d.config.today };
    req.bmsgs = [...(req.bmsgs ?? []), msg("sewar", { ar: `اكتملت المرحلة ${stage}.`, en: `Stage ${stage} passed.` }, { card: "stage_passed", stage })];
    const next = stage + 1; req.stage = next;
    if (next === 2) {
      req.plans = [wholeAppPlan(d, app_id), ...(req.plans ?? [])];
      req.bmsgs.push(msg("sewar", { ar: "إليك الخطة — راجعها في تبويب الخطط واعتمدها.", en: "Here's the plan — review it in the Plans tab and approve it." }));
    } else if (next === 3) {
      buildPreview(d, app_id); req.built = true; req.unsaved_changes = true;
      pushBuilderLedger(d, app_id, STAGE_COINS[3]);
      req.bmsgs.push(msg("sewar", { ar: "جرّبه في المعاينة. عندما تعمل كل الرحلات، اعتمد الشاشات.", en: "Try it in the Preview. When every journey works for you, approve the screens." }, { coins: STAGE_COINS[3] }));
    } else if (next === 4) {
      pushBuilderLedger(d, app_id, STAGE_COINS[4]);
      req.bmsgs.push(msg("sewar", { ar: "وصّلت البيانات — النماذج تحفظ الآن فعليًا.", en: "Connected the data — forms now save for real." }, { coins: STAGE_COINS[4] }));
    } else if (next === 5) {
      req.tests = [
        { label: { ar: "موظّف مشتريات ينشئ عقدًا ويرسله للاعتماد", en: "A procurement officer creates a contract and sends it for approval" }, pass: true },
        { label: { ar: "مدير يعتمد عقدًا فوق الحد", en: "A manager approves a contract above the limit" }, pass: true },
        { label: { ar: "كل دور يرى سجلاته فقط", en: "Each role sees only its own records" }, pass: true },
      ];
      pushBuilderLedger(d, app_id, STAGE_COINS[5]);
      req.bmsgs.push(msg("sewar", { ar: "شغّلت كل الرحلات كاختبارات — كلها ناجحة.", en: "Ran every journey as a test — all pass." }, { coins: STAGE_COINS[5] }));
    } else if (next === 6) {
      req.speed = [
        { label: { ar: "قائمة العقود تفتح في 0.6 ثانية", en: "Contracts list opens in 0.6s" }, pass: true },
        { label: { ar: "صفحة العقد تفتح في 0.4 ثانية", en: "Contract page opens in 0.4s" }, pass: true },
      ];
      pushBuilderLedger(d, app_id, STAGE_COINS[6]);
      req.bmsgs.push(msg("sewar", { ar: "فحصت سرعة كل شاشة — لا شاشات بطيئة.", en: "Checked how fast each screen opens — no slow screens." }, { coins: STAGE_COINS[6] }));
    } else if (next === 7) {
      req.bmsgs.push(msg("sewar", { ar: "كل شيء جاهز. انشر عندما تكون مستعدًا.", en: "Everything's ready. Publish when you're ready." }));
    }
    return d;
  });
  touch(); return get_builder(app_id);
};

/** Approve / reject / ask-changes on a plan (B5 §3.3). Approving the whole-app plan passes stage 2. */
export const builder_plan_decision = async (app_id: string, plan_id: string, decision: "approve" | "reject" | "changes", comment?: string) => {
  setState((d) => {
    const app = d.apps.find((a) => a.id === app_id); const req = builderReq(d, app_id); if (!app || !req) return d;
    const plan = (req.plans ?? []).find((p) => p.id === plan_id); if (!plan) return d;
    if (decision === "reject") {
      plan.status = "rejected";
      // Rejecting the stage-2 plan can't leave the client stuck — offer a fresh plan to review.
      if (plan.whole_app && req.stage === 2) {
        const v: import("@/data/types").BuilderPlanItem = { ...plan, id: uid("pl"), status: "waiting", date: d.config.today };
        req.plans = [v, ...(req.plans ?? [])];
        req.bmsgs = [...(req.bmsgs ?? []), msg("sewar", { ar: "حسنًا — راجع الخطة من جديد، أو صف ما تريد تغييره.", en: "No problem — review the plan again, or tell me what you'd like changed." }, { plan_id: v.id })];
      }
      return d;
    }
    if (decision === "changes") {
      plan.status = "rejected";
      const v: import("@/data/types").BuilderPlanItem = { ...plan, id: uid("pl"), status: "waiting", date: d.config.today, overview: { ar: `${plan.overview.ar} (مُحدّثة: ${comment ?? ""})`, en: `${plan.overview.en} (updated: ${comment ?? ""})` } };
      req.plans = [v, ...(req.plans ?? [])];
      req.bmsgs = [...(req.bmsgs ?? []), msg("user", { ar: comment ?? "", en: comment ?? "" }), msg("sewar", { ar: "حدّثت الخطة — راجع النسخة الجديدة.", en: "I've updated the plan — review the new version." })];
      return d;
    }
    // approve
    plan.status = "approved"; plan.by = "Zeina";
    if (plan.whole_app && req.stage === 2) {
      // stage-2 gate: pass it and build the screens.
      req.stage_dates = { ...(req.stage_dates ?? {}), 2: d.config.today };
      req.bmsgs = [...(req.bmsgs ?? []), msg("sewar", { ar: "اكتملت المرحلة 2.", en: "Stage 2 passed." }, { card: "stage_passed", stage: 2 })];
      req.stage = 3; buildPreview(d, app_id); req.built = true; req.unsaved_changes = true;
      pushBuilderLedger(d, app_id, STAGE_COINS[3]);
      req.bmsgs.push(msg("sewar", { ar: "بنيت الشاشات. جرّبها في المعاينة ثم اعتمدها.", en: "Built the screens. Try them in the Preview, then approve." }, { coins: STAGE_COINS[3] }));
    } else {
      // a post-live change plan → build it
      const coins = 15; req.unsaved_changes = true;
      req.bmsgs = [...(req.bmsgs ?? []), msg("sewar", { ar: "تم — نفّذت الخطة.", en: "Done — I've built the plan." }, { card: "changes", changes: plan.changes.map((c) => ({ label: c })), coins })];
      pushBuilderLedger(d, app_id, coins);
    }
    return d;
  });
  touch(); return get_builder(app_id);
};

const IS_QUESTION = (t: string) => /\?|^(how|what|can|does|is|why|هل|كيف|ما|لماذا|متى)\b/i.test(t.trim());

/** A chat message (B5 §4). A question → an answer, no coins. Post-live → a change plan Waiting for you. */
export const builder_send = async (app_id: string, text: string) => {
  const s0 = getState(); const req0 = builderReq(s0, app_id);
  const live = (req0?.stage ?? 1) >= 8 || s0.apps.find((a) => a.id === app_id)?.status === "published";
  setState((d) => {
    const req = builderReq(d, app_id); if (!req) return d;
    // The coins estimate now rides on the sent message (B8) — a question is free, so no estimate on it.
    req.bmsgs = [...(req.bmsgs ?? []), msg("user", { ar: text, en: text }, IS_QUESTION(text) ? {} : { coins: 15 })];
    if (IS_QUESTION(text)) { req.bmsgs.push(msg("sewar", { ar: "سؤال جيد — لا يكلّف شيئًا. يمكنني تعديل أي شيء هنا؛ صف التغيير لأجهّز خطة.", en: "Good question — that's free. I can change anything here; describe a change and I'll draft a plan." })); return d; }
    if (live) {
      const plan: import("@/data/types").BuilderPlanItem = { id: uid("pl"), title: { ar: text.slice(0, 48), en: text.slice(0, 48) }, status: "waiting", date: d.config.today,
        overview: { ar: `خطة لـ: ${text}`, en: `A plan for: ${text}` }, changes: [{ ar: text, en: text }] };
      req.plans = [plan, ...(req.plans ?? [])];
      req.bmsgs.push(msg("sewar", { ar: "إليك خطتي لذلك — راجعها في تبويب الخطط.", en: "Here's my plan for that — review it in the Plans tab." }, { plan_id: plan.id }));
    } else {
      req.bmsgs.push(msg("sewar", { ar: "سنصل إلى ذلك في مرحلته. تابع المراحل بالأعلى.", en: "We'll get to that in its stage. Follow the stages above." }));
    }
    return d;
  });
  touch(); return get_builder(app_id);
};

/** Save → "save my work now" only (B9 §2). It does NOT create a version — a version comes only from Publish. */
export const builder_save = async (app_id: string) => {
  setState((d) => { const req = builderReq(d, app_id); if (req) req.unsaved_changes = false; return d; });
  touch(); const n = getState().versions.filter((v) => v.app_id === app_id).reduce((m, v) => Math.max(m, v.number), 0);
  return ok({ version: n });
};

/** Publish (B9 §1–§2) — goes LIVE straight away (no expert review); a version is created ONLY here.
 *  v1 is the first publish; each later publish bumps the number and stores the "what's new" change lines. */
export const builder_publish = async (app_id: string, opts: { changes?: Loc[]; publish?: import("@/data/types").PublishChoices } = {}) => {
  const s0 = getState(); const app0 = s0.apps.find((a) => a.id === app_id);
  const prev = s0.versions.filter((v) => v.app_id === app_id).reduce((m, v) => Math.max(m, v.number), 0);
  const n = prev + 1;
  setState((d) => {
    const app = d.apps.find((a) => a.id === app_id); const req = builderReq(d, app_id); if (!app || !req) return d;
    req.unsaved_changes = false;
    if (opts.publish) {
      const ps = d.project_settings.find((p) => p.app_id === app_id);
      if (ps) {
        ps.publish = { ...ps.publish, ...opts.publish };
        // Mirror a chosen website/portal subdomain into the domain so every surface (Open, Domains) agrees.
        if (opts.publish.address && ps.domain) { const addr = `${opts.publish.address}.solvfast.com`; ps.domain.default_address = addr; ps.domain.cname = { ...ps.domain.cname, value: addr }; }
      }
    }
    const slug = app_id.replace(/^app-/, "");
    req.stage_dates = { ...(req.stage_dates ?? {}), 7: d.config.today };
    req.stage = 8;
    app.status = "published"; app.version = n; app.delivered_version = n; app.last_published_at = d.config.today;
    // Mark the previous live version not-live, add this one as live (a version = what was live at that moment).
    d.versions.forEach((v) => { if (v.app_id === app_id) v.is_live = false; });
    const changes = n === 1 ? undefined : (opts.changes && opts.changes.length ? opts.changes : [{ ar: "تحديثات", en: "Updates" }]);
    const summary: Loc = changes?.[0] ?? { ar: "النسخة الأولى", en: "First version" };
    d.versions.unshift({ id: uid("v"), app_id, number: n, author: "Zeina Mohamed", datetime: nowStr(), summary, is_live: true, kind: "published", changes: changes?.map((label) => ({ kind: "changed" as const, label })) });
    const addr = appLocation(app.case_key, slug, d.project_settings.find((p) => p.app_id === app_id)?.domain)?.address ?? `${slug}.solvfast.com`;
    req.bmsgs = [...(req.bmsgs ?? []), { id: uid("bm"), role: "sewar", text: { ar: `نُشر v${n}. إنه مباشر على ${addr}`, en: `Published v${n}. It's live at ${addr} ↗` } }];
    return d;
  });
  touch(); return ok({ version: n });
};
/** Senaiy's "What's new" for the NEXT publish — the change lines since the last publish (B9 §2.1). Empty only
 *  when the project has never been published (that publish becomes v1 · first version); otherwise never empty. */
export const builder_whats_new = (app_id: string): Loc[] => {
  const s = getState(); const req = builderReq(s, app_id);
  const everPublished = s.versions.some((v) => v.app_id === app_id) || !!s.apps.find((a) => a.id === app_id)?.delivered_version;
  if (!everPublished) return [];
  const msgs = req?.bmsgs ?? [];
  // Take `changes` cards + plan titles since the last "Published v…" message.
  let since = -1;
  msgs.forEach((m, i) => { if (m.role === "sewar" && m.text && /Published v|نُشر v/.test(m.text.en + m.text.ar)) since = i; });
  const lines: Loc[] = [];
  msgs.slice(since + 1).forEach((m) => {
    if (m.card === "changes" && m.changes) m.changes.forEach((c) => lines.push(c.label));
    else if (m.plan_id) { const pl = (req?.plans ?? []).find((p) => p.id === m.plan_id); if (pl?.title) lines.push(pl.title); }
  });
  if (lines.length === 0) lines.push({ ar: "تحسينات وإصلاحات", en: "Improvements and fixes" });
  return lines;
};
export const get_build_request = (app_id: string) => {
  const s = getState(); let req = s.build_requests.find((b) => b.app_id === app_id && b.status !== "published");
  if (!req) req = s.build_requests.find((b) => b.app_id === app_id);
  const est = req ? estimateCoins(req.stories, s.config) : { points: 0, coins: 0 };
  const scripted_reply = req ? s.config.scripted_replies.find((x) => x.id === req.scripted_reply_id) : undefined;
  return ok({ request: req, scripted_reply, estimate_points: est.points, estimate_coins: est.coins });
};
function scriptedFor(app_id: string, text: string) {
  const t = text.toLowerCase();
  return getState().config.scripted_replies.find((r) => (r.app_id === app_id || r.app_id === "__new__") && t.includes(r.prompt_match));
}
export const describe_request = async (app_id: string, text: string) => {
  const sr = scriptedFor(app_id, text);
  setState((d) => {
    // Get-or-create the open (non-published) request for this app, so describing works on existing apps too.
    let req = d.build_requests.find((b) => b.app_id === app_id && b.status !== "published");
    if (!req) {
      req = { id: uid("br"), app_id, status: "draft", stories: [], cap_coins: 0, consumed_coins: 0, messages: [] };
      d.build_requests.push(req);
    }
    req.messages.push({ id: uid("m"), role: "user", text: { ar: text, en: text }, ts: nowStr() });
    req.unsaved_changes = true; // a change is now in progress (patch v1.2 §5)
    if (sr?.kind === "agent") {
      req.messages.push({ id: uid("m"), role: "sewar", kind: "agent", agent_id: sr.ready_agent_id, text: { ar: "هذا الطلب يحتاج وكيلًا، وفريقنا يبني الوكلاء.", en: "This request needs an agent, and our team builds agents." }, ts: nowStr() });
    } else if (sr?.kind === "plan" && sr.stories) {
      req.scripted_reply_id = sr.id; req.status = "awaiting_approval";
      req.stories = sr.stories.map((st) => ({ id: uid("st"), text: st.text, points: st.points, in_app_agent: false, removed: false }));
      req.cap_coins = sr.cap_coins ?? capFor(estimateCoins(req.stories, d.config).coins, d.config);
      req.messages.push({ id: uid("m"), role: "sewar", kind: "plan", text: { ar: "خطة جاهزة للاعتماد", en: "Plan ready to approve" }, ts: nowStr() });
    } else if (sr?.kind === "ready_app") {
      req.scripted_reply_id = sr.id;
      req.messages.push({ id: uid("m"), role: "sewar", kind: "ready_app", text: { ar: "وجدت تطبيقًا جاهزًا قريبًا", en: "I found a close ready app" }, ts: nowStr() });
    }
    return d;
  });
  touch();
  const s = getState(); const req = s.build_requests.find((b) => b.app_id === app_id && b.status !== "published");
  return ok({ reply: sr ? { kind: sr.kind, ready_app: sr.ready_app, stories: req?.stories, estimate_coins: req ? estimateCoins(req.stories, s.config).coins : 0, cap_coins: req?.cap_coins } : null });
};
export const choose_ready_app = async (app_id: string, choice: "customize" | "build_new") => {
  setState((d) => { const req = d.build_requests.find((b) => b.app_id === app_id && b.status !== "published"); if (req) req.ready_choice = choice; return d; });
  touch(); const sr = getState().build_requests.find((b) => b.app_id === app_id)?.scripted_reply_id;
  const r = getState().config.scripted_replies.find((x) => x.id === sr);
  return ok({ estimate_coins: choice === "customize" ? r?.ready_app?.coins_customize : r?.ready_app?.coins_build });
};
export const toggle_in_app_agent = async (app_id: string, story_id: string, on: boolean) => {
  setState((d) => { const st = d.build_requests.find((b) => b.app_id === app_id)?.stories.find((x) => x.id === story_id); if (st) st.in_app_agent = on; return d; });
  touch(); return get_build_request(app_id);
};
export const remove_story = async (app_id: string, story_id: string) => {
  setState((d) => { const st = d.build_requests.find((b) => b.app_id === app_id)?.stories.find((x) => x.id === story_id); if (st) st.removed = true; return d; });
  touch(); return get_build_request(app_id);
};
export const approve_plan = async (app_id: string) => {
  setState((d) => { const req = d.build_requests.find((b) => b.app_id === app_id && b.status !== "published"); if (req) { req.status = "building"; req.started_at = new Date().toISOString(); req.phase_key = "business"; } return d; });
  touch(); return ok({ status: "building" });
};
const PHASES = ["business", "planning", "screens", "data", "testing", "performance", "launch"];
export const get_build_progress = (app_id: string) => {
  const s = getState(); const req = s.build_requests.find((b) => b.app_id === app_id && b.status !== "published");
  if (!req || !req.started_at) return ok({ phases: [], consumed_coins: req?.consumed_coins ?? 0, available: coinsAvailable(s), capped: false, done: false });
  const sr = s.config.scripted_replies.find((x) => x.id === req.scripted_reply_id);
  // Consumed coins = the sum of the phase plan (310 for scenario 2) when present, else the estimate.
  const total = sr?.phase_coin_plan ? sr.phase_coin_plan.reduce((n, p) => n + p.coins, 0) : (sr?.total_coins ?? estimateCoins(req.stories, s.config).coins);
  const frac = elapsedFraction(req.started_at, 15000);
  const doneCount = Math.min(PHASES.length, Math.floor(frac * PHASES.length));
  const phases = PHASES.map((k, i) => ({ key: k, status: i < doneCount ? "done" : i === doneCount && frac < 1 ? "running" : frac >= 1 ? "done" : "pending" }));
  const consumed = Math.round(total * frac);
  const done = frac >= 1;
  // On completion, commit the ledger row + mark app ready (idempotent).
  if (done && req.status === "building") {
    setState((d) => {
      const r2 = d.build_requests.find((b) => b.id === req.id); if (!r2) return d;
      r2.status = "ready_to_try"; r2.consumed_coins = total; r2.phase_key = "launch"; r2.unsaved_changes = true;
      if (!d.ledger.find((l) => l.build_request_id === r2.id)) {
        d.ledger.unshift({ id: uid("cl"), date: d.config.today, app_id, request_label: r2.messages.find((m) => m.role === "user")?.text ?? { ar: "طلب", en: "Request" }, coins: total, build_request_id: r2.id });
      }
      return d;
    });
    touch();
  }
  return ok({ phase_key: PHASES[Math.min(doneCount, PHASES.length - 1)], phases, consumed_coins: done ? total : consumed, available: coinsAvailable(getState()), used_this_month: usedThisMonth(getState()), capped: consumed >= req.cap_coins && !done, done });
};
export const raise_cap = async (app_id: string) => {
  setState((d) => {
    const req = d.build_requests.find((b) => b.app_id === app_id);
    if (req) {
      req.cap_coins += d.config.coins_config.raise_cap_step;
      if (req.status === "paused") { req.status = "building"; req.started_at = new Date().toISOString(); } // resume
    }
    return d;
  });
  touch(); return get_build_request(app_id);
};
export const stop_here = async (app_id: string) => {
  setState((d) => { const req = d.build_requests.find((b) => b.app_id === app_id); if (req) req.status = "paused"; return d; });
  touch(); return ok({ status: "paused" });
};

// ===== Publish =====
const OWN_RECORDS_FAIL = new Set<string>(["app-visa-portal"]); // scenario 6: fails once until fixed
const fixedOwnRecords = new Set<string>();
export const start_publish = (app_id: string, risk_items: string[] = []) => {
  const s = getState(); const app = s.apps.find((a) => a.id === app_id);
  const ownFails = OWN_RECORDS_FAIL.has(app_id) && !fixedOwnRecords.has(app_id) && app?.audience !== "employees";
  type Check = { key: string; label: Loc; result: "passed" | "failed" };
  const checks: Check[] = [
    { key: "validators", label: { ar: "المدقّقات", en: "Validators" }, result: "passed" },
    { key: "app_tests", label: { ar: "الاختبارات", en: "Tests" }, result: "passed" },
    { key: "own_records", label: { ar: "فحص السجلات الخاصة", en: "Own-records check" }, result: ownFails ? "failed" : "passed" },
  ];
  // The project type adds its own checks (Phase 9 §3.2); own-records is already covered above, so skip a dupe.
  const caseDef = s.config.cases.find((c) => c.key === app?.case_key);
  (caseDef?.extra_checks ?? []).forEach((ec) => { if (ec.key !== "own_records") checks.push({ key: ec.key, label: ec.label, result: "passed" }); });
  // A project's first publish (never delivered) is itself high-risk (§11.3), on top of any scripted risk items.
  const effectiveRisk = (!app?.version || app.version === 0) ? [...risk_items, "first_publish_app"] : risk_items;
  const level = classifyRisk(effectiveRisk, checks.some((c) => c.result === "failed"), s.config);
  const goesLive = level === "high" ? "one_business_day" : "now";
  return ok({
    needs_liability_ack: !s.subscription.liability_acknowledged,
    summary: app ? { ar: `تحديث ${app.name.ar}`, en: `Update to ${app.name.en}` } : { ar: "", en: "" },
    checks, classification: level,
    risk_items: s.config.risk_rules.high.filter((r) => effectiveRisk.includes(r.key)),
    goes_live: goesLive, expected_at: level === "high" ? s.config.review_sla.new_app : undefined,
  });
};
/** Publish popup for an Implementation step — same shape as start_publish so ONE PublishDialog serves both. */
export const start_publish_step = (step_key: string, risk_items: string[] = []) => {
  const s = getState();
  const step = s.impl_steps.find((x) => x.key === step_key);
  const checks: { key: string; label: Loc; result: "passed" | "failed" }[] = [
    { key: "validators", label: { ar: "المدقّقات", en: "Validators" }, result: "passed" },
    { key: "app_tests", label: { ar: "الاختبارات", en: "Tests" }, result: "passed" },
  ];
  const level = classifyRisk(risk_items, false, s.config);
  return ok({
    needs_liability_ack: !s.subscription.liability_acknowledged,
    summary: step ? { ar: `التنفيذ · ${step.name.ar}`, en: `Implementation · ${step.name.en}` } : { ar: "", en: "" },
    checks, classification: level,
    risk_items: s.config.risk_rules.high.filter((r) => risk_items.includes(r.key)),
    goes_live: level === "high" ? "one_business_day" : "now",
    expected_at: level === "high" ? s.config.review_sla.change : undefined,
  });
};
export const acknowledge_liability = async () => {
  setState((d) => { d.subscription.liability_acknowledged = true; d.subscription.liability = { acked_by: "Zeina Mohamed", acked_at: nowStr() }; return d; });
  touch(); return ok({ acknowledged: true });
};
export const ask_agent_to_fix = async (app_id: string) => { fixedOwnRecords.add(app_id); touch(); return ok({ fixed: true }); };
export const confirm_publish = async (app_id: string, level: "low" | "high") => {
  if (level === "high") {
    setState((d) => {
      const app = d.apps.find((a) => a.id === app_id); if (app) app.status = "in_review";
      d.reviews.unshift({ id: uid("rv"), app_id, version: (app?.version ?? 0), summary: { ar: "تغيير عالي المخاطر", en: "High-risk change" }, status: "submitted", expected_at: d.config.review_sla.new_app.en, expert: "Mariam S.", comments: [] });
      return d;
    });
    touch(); return ok({ classification: "high", app_status: "in_review" });
  }
  const dep = { id: uid("dep"), app_id, version: (getState().apps.find((a) => a.id === app_id)?.version ?? 0) + 1, status: "queued", started_at: new Date().toISOString() };
  setState((d) => { d.deployments.unshift(dep); return d; });
  touch(); return ok({ classification: "low", deployment: dep });
};
export const get_deployment = (id: string) => {
  const s = getState(); const dep = s.deployments.find((x) => x.id === id);
  if (!dep) return ok({ status: "live", version: 0 });
  const frac = elapsedFraction(dep.started_at, 4000);
  const steps = ["queued", "building", "migrating", "live"];
  const status = steps[Math.min(steps.length - 1, Math.floor(frac * steps.length))];
  if (frac >= 1 && dep.status !== "live") {
    setState((d) => {
      const x = d.deployments.find((y) => y.id === id); if (x) x.status = "live";
      const app = d.apps.find((a) => a.id === x?.app_id);
      if (app && x) {
        app.version = x.version; app.status = "published"; app.last_published_at = d.config.today;
        d.versions.filter((v) => v.app_id === app.id).forEach((v) => (v.is_live = false));
        d.versions.unshift({ id: uid("v"), app_id: app.id, number: x.version, author: "Sewar", datetime: nowStr(), summary: { ar: "نُشر عبر سِوار", en: "Published via Sewar" }, is_live: true });
        markDelivered(d, app.id, x.version); // deliverables go Preparing → Ready
      }
      return d;
    });
    touch();
  }
  return ok({ status: frac >= 1 ? "live" : status, version: dep.version });
};

// ===== Reviews / experts / versions / docs / test =====
export const list_reviews = () => ok({ reviews: getState().reviews });
export const get_review = (id: string) => ok({ review: getState().reviews.find((r) => r.id === id) });
export const resubmit_review = async (id: string) => { setState((d) => { const r = d.reviews.find((x) => x.id === id); if (r) { r.status = "in_review"; r.sent_at = d.config.now; } return d; }); touch(); return ok({ status: "in_review" }); };
// ===== Support requests (R4) =====
const EXPERT_RATE = () => getState().config.expert_rate; // SAR/hour
const IMPL_RATE = IMPL_RATE_SAR; // USD 40 × 3.75
type SReq = import("@/data/types").SupportRequest;
/** Move a request to a status, recording the change on its history (R4 §3.1). */
function setStatus(r: SReq, status: string, now: string) {
  if (r.status !== status || r.history.length === 0) r.history.push({ status, at: now });
  r.status = status; r.updated = now;
}
/** A team touch: stamps first-response + the rolling "every response" clock. */
function teamTouch(r: SReq, now: string) {
  if (!r.first_response_at) r.first_response_at = now;
  r.last_team_response_at = now;
}

export const list_requests = () => ok({ requests: getState().support_requests });
export const get_request = (id: string) => ok({ request: getState().support_requests.find((r) => r.id === id) });

/** Create a request — only called when the Send step sends it (R4 §2.5). Status New; sequential REQ id. */
export const create_request = async (payload: Partial<SReq> & { subject: Loc; category: string; type: string }) => {
  const d0 = getState();
  const nextNum = Math.max(1041, ...d0.support_requests.map((r) => Number(r.id.replace("REQ-", "")) || 0)) + 1;
  const id = `REQ-${nextNum}`;
  const now = d0.config.now;
  setState((d) => {
    const req: SReq = {
      id, subject: payload.subject, category: payload.category, type: payload.type,
      status: "new", priority: payload.priority ?? "medium",
      created: now, updated: now,
      app_id: payload.app_id, project_id: payload.project_id, version: payload.version,
      impl_module: payload.impl_module, impl_excerpt: payload.impl_excerpt,
      hours_needed: payload.hours_needed, session_topic: payload.session_topic, session_slot: payload.session_slot, tier_choice: payload.tier_choice,
      meet_via: payload.meet_via, phone: payload.phone,
      agent_works_in: payload.agent_works_in, agent_reports_to: payload.agent_reports_to, agent_needs_approval: payload.agent_needs_approval,
      what: payload.what, what_for: payload.what_for, attachments: payload.attachments ?? [],
      history: [{ status: "new", at: now }],
    };
    d.support_requests.unshift(req);
    // "Extra session" books the chosen slot now as Requested (it uses one of the 5 remaining sessions).
    if (payload.type === "extra_session" && payload.session_slot) {
      const [day, slot] = payload.session_slot.split("|");
      if (day && slot) d.sessions.unshift({ id: uid("s"), title: payload.session_topic ?? { ar: "جلسة", en: "Session" }, date: `${day} ${slot.split("–")[0]}`, duration_min: 120, person: "Ahmad Al-Rashid", with_people: ["Ahmad Al-Rashid"], status: "requested" });
    }
    return d;
  });
  touch(); return ok({ id });
};

export const decline_estimate = async (id: string, reason?: string) => { setState((d) => { const r = d.support_requests.find((x) => x.id === id); if (r?.estimate) { r.estimate.status = "declined"; if (reason) r.estimate.declined_reason = { ar: reason, en: reason }; setStatus(r, "closed", d.config.now); } return d; }); touch(); return ok({}); };

/** Pay (or defer) an Estimate / More-hours decision through the purchase popup (R4 §3.3). */
export const pay_hours = async (id: string, which: "estimate" | "more_hours", onInvoice = false) => {
  const rcpt = onInvoice ? undefined : receiptNo();
  setState((d) => {
    const r = d.support_requests.find((x) => x.id === id); if (!r) return d;
    const dec = which === "estimate" ? r.estimate : r.more_hours; if (!dec) return d;
    dec.status = "approved";
    if (which === "more_hours" && r.estimate) r.estimate.hours += dec.hours;
    d.invoices.unshift({ id: nextInvoiceNo(d), type: "installation", period: { ar: `ساعات خبير · ${id}`, en: `Expert hours · ${id}` }, date: d.config.now.slice(0, 10), amount: dec.amount, status: onInvoice ? "due" : "paid", ...(onInvoice ? {} : { receipt: rcpt!, paid_on: d.config.now.slice(0, 10), method: "•••• " + d.subscription.card.last4 }) });
    if (which === "estimate") setStatus(r, "in_progress", d.config.now); else r.updated = d.config.now;
    return d;
  });
  touch(); return ok({ receipt: rcpt });
};

/** Approve more expert hours — adds an Expert-hours Due invoice (not a recurring line, so the monthly total is unchanged). */
export const decline_more_hours = async (id: string, reason?: string) => { setState((d) => { const r = d.support_requests.find((x) => x.id === id); if (r?.more_hours) { r.more_hours.status = "declined"; if (reason) r.more_hours.declined_reason = { ar: reason, en: reason }; r.updated = d.config.now; } return d; }); touch(); return ok({}); };
/** Pay the approved implementation hours (R4 §2.3) — hours are added to the plan once paid. */
export const pay_impl_hours = async (id: string, onInvoice = false) => {
  const rcpt = onInvoice ? undefined : receiptNo();
  setState((d) => {
    const r = d.support_requests.find((x) => x.id === id); if (!r?.hours_pay_due || !r.hours_needed) return d;
    const h = r.hours_needed;
    d.subscription.counters.impl_hours_total += h;
    const fee = d.subscription.onetime_fees.find((f) => f.key === "implementation");
    if (fee) { fee.total += h * IMPL_RATE; const total = d.subscription.counters.impl_hours_total; fee.label = { ar: `رسوم التنفيذ — ${total} ساعة`, en: `Implementation fees — ${total} hours` }; }
    const inv = d.invoices.find((i) => i.type === "implementation" && i.status === "due" && i.period.en.includes(id));
    if (inv && !onInvoice) { inv.status = "paid"; inv.receipt = rcpt!; inv.paid_on = d.config.now.slice(0, 10); inv.method = "•••• " + d.subscription.card.last4; }
    r.hours_pay_due = undefined; r.resolved_card = true; setStatus(r, "resolved", d.config.now);
    return d;
  });
  touch(); return ok({ receipt: rcpt });
};

/** Client answers the Resolved card (R4 §3.3). */
export const resolve_request = async (id: string, close: boolean) => {
  setState((d) => { const r = d.support_requests.find((x) => x.id === id); if (r) { r.resolved_card = false; if (close) r.resolved_date = d.config.now.slice(0, 10); setStatus(r, close ? "closed" : "in_progress", d.config.now); } return d; });
  touch(); return ok({});
};

// ----- Prototype-controls actions (R4 §3.4) — the support team / expert act here, never on client screens -----
/** Set a request's status (Set status control). "waiting_for_you" contacts the client off-platform. */
export const pc_set_status = async (id: string, status: string, assignee?: string) => {
  setState((d) => {
    const r = d.support_requests.find((x) => x.id === id); if (!r) return d;
    if (assignee) { r.assignee = assignee; r.assignee_role = r.category === "projects_sewar" ? "expert" : "support"; }
    teamTouch(r, d.config.now);
    if (status === "resolved") r.resolved_card = true;
    setStatus(r, status, d.config.now);
    return d;
  });
  touch(); return ok({});
};
export const pc_send_estimate = async (id: string, hours: number) => {
  setState((d) => { const r = d.support_requests.find((x) => x.id === id); if (r) { r.estimate = { hours, amount: hours * EXPERT_RATE(), note: r.what, assignee: r.assignee ?? "Mariam S.", status: "pending" }; teamTouch(r, d.config.now); setStatus(r, "waiting_for_you", d.config.now); } return d; });
  touch(); return ok({});
};
export const pc_ask_more_hours = async (id: string, hours: number) => {
  setState((d) => { const r = d.support_requests.find((x) => x.id === id); if (r) { r.more_hours = { hours, amount: hours * EXPERT_RATE(), reason: { ar: "يلزم وقت إضافي لإنهاء العمل.", en: "More time is needed to finish the work." }, status: "pending" }; teamTouch(r, d.config.now); setStatus(r, "waiting_for_you", d.config.now); } return d; });
  touch(); return ok({});
};
/** Approve an Implementation-hours request: create a Due invoice and show the client a Pay card (R4 §2.3). */
export const pc_approve_impl_hours = async (id: string) => {
  setState((d) => {
    const r = d.support_requests.find((x) => x.id === id); if (!r?.hours_needed) return d;
    const h = r.hours_needed;
    d.invoices.unshift({ id: nextInvoiceNo(d), type: "implementation", period: { ar: `${h} ساعة تنفيذ · ${id}`, en: `${h} implementation hours · ${id}` }, date: d.config.now.slice(0, 10), amount: h * IMPL_RATE, status: "due" });
    teamTouch(r, d.config.now); r.hours_pay_due = h * IMPL_RATE; setStatus(r, "in_progress", d.config.now);
    return d;
  });
  touch(); return ok({});
};
export const pc_resolve_request = async (id: string) => { setState((d) => { const r = d.support_requests.find((x) => x.id === id); if (r) { teamTouch(r, d.config.now); r.resolved_card = true; setStatus(r, "resolved", d.config.now); } return d; }); touch(); return ok({}); };
/** Demo: set the customization credit to a given % remaining (Implementation dashboard warning, I3). */
export const pc_set_credit = async (pct: number) => {
  setState((d) => {
    const total = d.wallet.monthly_grant + d.wallet.topup_coins_added;
    const used = Math.round(total * (1 - pct / 100));
    d.ledger = used > 0 ? [{ id: "pc-credit", date: d.config.today, app_id: "", request_label: { ar: "تخصيص", en: "Customization" }, coins: used }] : [];
    return d;
  });
  touch(); return ok({});
};
/** Senaiy marks a custom-agent request ready — the client can then hire the agent (R4 §2.4). */
export const pc_agent_ready = async (id: string, agentId?: string) => {
  setState((d) => { const r = d.support_requests.find((x) => x.id === id); if (r) { r.agent_ready = true; if (agentId) r.agent_id = agentId; teamTouch(r, d.config.now); setStatus(r, "resolved", d.config.now); } return d; });
  touch(); return ok({});
};
export const list_versions = (app_id: string) => ok({ versions: getState().versions.filter((v) => v.app_id === app_id) });
export const restore_version = async (app_id: string, number: number) => {
  // B9 §4.2 — loads that version into the builder as UNPUBLISHED changes. It does NOT create a version and
  // never goes live by itself (the client publishes to make it live again).
  setState((d) => {
    const req = d.build_requests.find((b) => b.app_id === app_id && b.status !== "published");
    if (req) req.unsaved_changes = true;
    // A live project now has newer (restored) changes → header/list read status alone, so surface them there too.
    const app = d.apps.find((a) => a.id === app_id);
    if (app?.status === "published") app.status = "published_changes_saved";
    return d;
  });
  touch(); return ok({ app_id, restored_from: number });
};
/** Prototype-only demo (Phase-6 §5): simulate the Sewar expert's decision on a review request. */
export const simulate_review_decision = async (id: string, decision: "approve" | "request_changes", comment?: string, page?: string) => {
  setState((d) => {
    const rv = d.reviews.find((r) => r.id === id); if (!rv) return d;
    if (decision === "request_changes") {
      rv.status = "changes_requested"; rv.decided_at = d.config.now.slice(0, 10);
      if (comment?.trim()) rv.comments.push({ author: rv.expert, text: { ar: comment.trim(), en: comment.trim() }, datetime: d.config.now, page: page ? { ar: page, en: page } : undefined });
      const app = d.apps.find((a) => a.id === rv.app_id); if (app && app.status === "in_review") app.status = "saved";
      return d;
    }
    rv.status = "approved"; rv.decided_at = d.config.now.slice(0, 10);
    const app = d.apps.find((a) => a.id === rv.app_id);
    if (app) { app.status = "published"; app.version = rv.version; app.last_published_at = d.config.today; markDelivered(d, app.id, rv.version); }
    return d;
  });
  touch(); return ok({ status: getState().reviews.find((r) => r.id === id)?.status });
};
export const message_expert = async (id: string, text: string) => {
  setState((d) => { const rv = d.reviews.find((r) => r.id === id); if (rv) rv.comments.push({ author: "Zeina Mohamed", text: { ar: text, en: text }, datetime: d.config.now }); return d; });
  touch(); return ok({});
};
export const get_project_doc = (app_id: string) => {
  const s = getState();
  const doc = s.project_docs.find((p) => p.app_id === app_id);
  const month = s.ledger.filter((r) => r.app_id === app_id).reduce((n, r) => n + r.coins, 0);
  return ok({ doc, coins_month: month, coins_total: doc?.coins_total ?? 0 });
};
// ===== Project settings (R5 §7) =====
export const get_project_settings = (app_id: string) => {
  const s = getState();
  return ok({ settings: s.project_settings.find((p) => p.app_id === app_id), app: s.apps.find((a) => a.id === app_id) });
};
/** Connecting an integration is a platform-level action (R5 §7) — it flips the shared catalogue status. */
export const connect_integration = async (key: string) => {
  setState((d) => { const it = d.config.integrations_catalogue.find((x) => x.key === key); if (it) it.status = "connected"; return d; });
  touch(); return ok({});
};
export const save_project_settings = async (app_id: string, patch: Partial<ProjectSettings>, appPatch?: { name?: Loc; audience?: "employees" | "customers" | "both" }) => {
  setState((d) => {
    const i = d.project_settings.findIndex((p) => p.app_id === app_id); if (i >= 0) d.project_settings[i] = { ...d.project_settings[i], ...patch };
    if (appPatch) { const a = d.apps.find((x) => x.id === app_id); if (a) { if (appPatch.name) a.name = appPatch.name; if (appPatch.audience) a.audience = appPatch.audience; } }
    return d;
  });
  touch(); return ok({ settings: getState().project_settings.find((p) => p.app_id === app_id) });
};

/** Senaiy drafts a project description from a short prompt (U2 §5 General). Mock — returns a draft, never saves. */
export const generate_description = async (app_id: string, prompt: string) => {
  await new Promise((r) => setTimeout(r, 1100));
  const app = getState().apps.find((x) => x.id === app_id);
  const name = app ? app.name.en : "this app";
  const seed = prompt.trim();
  const en = seed
    ? `${seed.charAt(0).toUpperCase()}${seed.slice(1)}. ${name} helps your team do this in one place, with the steps, approvals and records kept together so nothing is missed.`
    : `${name} brings this work into one place, with the steps, approvals and records kept together so your team always knows what to do next.`;
  const ar = seed
    ? `${seed}. يساعد ${app ? app.name.ar : "هذا التطبيق"} فريقك على إنجاز ذلك في مكان واحد، مع حفظ الخطوات والاعتمادات والسجلات معًا حتى لا يفوت شيء.`
    : `يجمع ${app ? app.name.ar : "هذا التطبيق"} هذا العمل في مكان واحد، مع حفظ الخطوات والاعتمادات والسجلات معًا ليعرف فريقك دائمًا الخطوة التالية.`;
  return ok({ draft: { ar, en } });
};

export const list_personas = (app_id: string) => ok({ personas: getState().personas.filter((p) => p.app_id === app_id) });
export const list_scenarios = (app_id: string) => ok({ scenarios: getState().scenarios.filter((s) => s.app_id === app_id) });
export const run_scenario = async (app_id: string, id: string) => {
  setState((d) => { const sc = d.scenarios.find((s) => s.id === id); if (sc) { const fixed = fixedOwnRecords.has(app_id); sc.last_result = sc.is_own_records_check && !fixed ? "failed" : "passed"; sc.steps = sc.steps.map((st) => ({ ...st, passed: sc.is_own_records_check && !fixed ? st.passed : true })); } return d; });
  touch(); const sc = getState().scenarios.find((s) => s.id === id); return ok({ result: sc?.last_result, steps: sc?.steps });
};
export const add_scenario = async (app_id: string, sentence: string) => { const id = uid("ts"); setState((d) => { d.scenarios.push({ id, app_id, sentence: { ar: sentence, en: sentence }, is_own_records_check: false, steps: [] }); return d; }); touch(); return ok({ id }); };
export const list_documents = () => ok({ documents: getState().documents });
export const get_document = (id: string) => ok({ document: getState().documents.find((d) => d.id === id) });

// ===== Deliverables (Phase 9 §4) =====
const deliveredTimers: Record<string, number> = {}; // app_id → wall-clock ms when it last went live (for Preparing)
function markDelivered(d: StoreState, app_id: string, version: number) {
  const app = d.apps.find((a) => a.id === app_id);
  if (app) { app.delivered_version = version; app.delivered_at = d.config.today; }
  deliveredTimers[app_id] = Date.now();
}
export const get_deliverables = (app_id: string) => {
  const s = getState();
  const app = s.apps.find((a) => a.id === app_id);
  const delivered = !!app?.delivered_version && app.delivered_version > 0;
  const fresh = deliveredTimers[app_id];
  const preparing = fresh !== undefined && Date.now() - fresh < 3000;
  const rows = s.deliverables.filter((dv) => dv.app_id === app_id).map((dv) => ({
    ...dv, state: !delivered ? "ready_after_publish" : preparing ? "preparing" : "ready",
  }));
  const caseDef = s.config.cases.find((c) => c.key === app?.case_key);
  const newerSaved = app?.status === "published_changes_saved";
  return ok({ deliverables: rows, app, type: caseDef, delivered, delivered_version: app?.delivered_version, delivered_at: app?.delivered_at, newer_saved: newerSaved });
};

// ===== Agents =====
const agentUsed = (a: StoreState["agents"][number]) => (a.usage_daily && a.usage_daily.length ? a.usage_daily.reduce((n, x) => n + x, 0) : a.credits_used);
const hydrateAgent = (a: StoreState["agents"][number]) => {
  const cfg = getState().config;
  return { ...a, avatar: a.avatar ?? AGENT_AVATAR[a.id], credits_used: agentUsed(a), plan_price: a.hired_plan_key ? agentPlanPrice(a, cfg, a.hired_plan_key) : undefined, credits_allowance: a.cycle_allowance ?? (a.hired_plan_key ? agentAllowance(a, cfg, a.hired_plan_key) : a.ft_allowance) };
};
export const list_hired_agents = () => ok({ agents: getState().agents.filter((a) => a.is_hired).map(hydrateAgent) });
export const list_catalogue_agents = (app_filter?: string) => {
  const s = getState();
  // O14 §3 — the AI Agents Marketplace catalogue must NEVER depend on the client's data (a marketplace is never
  // empty). Earlier it was gated by `works_in ∈ (subscription apps ∪ subscribed packages)`, but agents' works_in
  // are `app-*` while marketplace.app_ids are `ca-*`, so the only matching ids came from s.apps(origin=subscription)
  // — which onboarding empties → empty catalogue. We now list every catalogue agent, hired ones included (O14 §2
  // shows them with an "on your team" state), overriding the old §6.1 "hide hired" rule. Built-for-you first.
  return ok({ agents: s.agents.filter((a) => !app_filter || app_filter === "all" || a.works_in.includes(app_filter)).sort((a, b) => Number(!!b.is_custom) - Number(!!a.is_custom)).map(hydrateAgent) });
};
export const get_agent = (id: string) => {
  const s = getState(); const a = s.agents.find((x) => x.id === id); if (!a) return ok({ agent: null });
  const plans = ["on_call", "part_time", "full_time"].map((k) => ({ key: k, price: agentPlanPrice(a, s.config, k), allowance: agentAllowance(a, s.config, k) }));
  return ok({ agent: { ...hydrateAgent(a), plans, renews_on: s.config.agent_cycle.renews } });
};
const PLAN_RANK: Record<string, number> = { on_call: 1, part_time: 2, full_time: 3 };
const txRow = (d: StoreState, type: "hire" | "plan_change" | "overtime" | "release", a: StoreState["agents"][number], credits: number, amount: number) =>
  d.transactions.unshift({ id: uid("tx"), date: d.config.now.slice(0, 10), type, agent_id: a.id, agent: a.name, credits, amount });

/** Hire an agent (R6 §6.2): plan + optional overtime + reports-to; prorated charge now; transactions + Paid invoice. */
export const hire_agent = async (id: string, plan_key: string, reports_to: string, overtime_key?: string) => {
  const rcpt = receiptNo();
  setState((d) => {
    const a = d.agents.find((x) => x.id === id); if (!a) return d;
    a.is_hired = true; a.hired_plan_key = plan_key; a.reports_to = reports_to; a.status = "active";
    const price = agentPlanPrice(a, d.config, plan_key), cycleCredits = prorateAgentCredits(agentAllowance(a, d.config, plan_key));
    a.cycle_allowance = cycleCredits; // the first cycle is prorated to the agent cycle's days left (R6 §2.6)
    txRow(d, "hire", a, cycleCredits, prorateAgent(price));
    d.invoices.unshift({ id: nextInvoiceNo(d), type: "installation", period: { ar: `توظيف ${a.name.ar}`, en: `Hire ${a.name.en}` }, date: d.config.now.slice(0, 10), amount: prorateAgent(price), status: "paid", receipt: rcpt, paid_on: d.config.now.slice(0, 10), method: "•••• " + d.subscription.card.last4 });
    const pkg = overtime_key ? d.config.overtime_packages.find((p) => p.key === overtime_key) : undefined;
    if (pkg) { a.overtime_credits = (a.overtime_credits ?? 0) + pkg.credits; txRow(d, "overtime", a, pkg.credits, pkg.price); d.invoices.unshift({ id: nextInvoiceNo(d), type: "installation", period: { ar: `وقت إضافي · ${a.name.ar}`, en: `Overtime · ${a.name.en}` }, date: d.config.now.slice(0, 10), amount: pkg.price, status: "paid" }); }
    return d;
  });
  touch(); return ok({ receipt: rcpt });
};
/** Change plan (R6 §5.3): a larger plan applies now (prorated difference charged); a smaller one at next renewal. */
export const change_agent_plan = async (id: string, plan_key: string, pay_mode: "now" | "next_invoice" = "now") => {
  const rcpt = receiptNo();
  setState((d) => {
    const a = d.agents.find((x) => x.id === id); if (!a) return d;
    const current = a.hired_plan_key ?? "on_call";
    const larger = PLAN_RANK[plan_key] > PLAN_RANK[current];
    if (larger) {
      const oldAllow = a.cycle_allowance ?? agentAllowance(a, d.config, current);
      const r2 = (n: number) => Math.round(n * 100) / 100;
      const diff = r2(agentPlanPrice(a, d.config, plan_key)) - r2(agentPlanPrice(a, d.config, current));
      const addCredits = prorateAgentCredits(agentAllowance(a, d.config, plan_key) - agentAllowance(a, d.config, current));
      a.hired_plan_key = plan_key; delete a.plan_from_renewal;
      a.cycle_allowance = oldAllow + addCredits; // this cycle gains the prorated difference (R6 §2.6)
      txRow(d, "plan_change", a, addCredits, prorateAgent(diff));
      const onNext = pay_mode === "next_invoice";
      if (prorateAgent(diff) > 0) d.invoices.unshift({ id: nextInvoiceNo(d), type: "installation", period: { ar: `تغيير خطة · ${a.name.ar}`, en: `Plan change · ${a.name.en}` }, date: onNext ? d.subscription.next_billing : d.config.now.slice(0, 10), amount: prorateAgent(diff), status: onNext ? "due" : "paid", ...(onNext ? {} : { receipt: rcpt, paid_on: d.config.now.slice(0, 10), method: "•••• " + d.subscription.card.last4 }) });
    } else {
      a.plan_from_renewal = plan_key; // the smaller plan (and its allowance) take effect at renewal, not now
      txRow(d, "plan_change", a, 0, 0);
    }
    return d;
  });
  touch(); const s = getState(); return ok({ pay_lines: computePayLines(s), monthly_total: monthlyTotal(s), receipt: rcpt });
};
export const release_agent = async (id: string) => { setState((d) => { const a = d.agents.find((x) => x.id === id); if (a) { a.status = "leaving"; a.leaving_on = d.subscription.next_billing; txRow(d, "release", a, 0, 0); } return d; }); touch(); return ok({ status: "leaving" }); };
export const keep_agent = async (id: string) => { setState((d) => { const a = d.agents.find((x) => x.id === id); if (a) { a.status = "active"; delete a.leaving_on; const i = d.transactions.findIndex((tx) => tx.agent_id === id && tx.type === "release"); if (i >= 0) d.transactions.splice(i, 1); } return d; }); touch(); return ok({ status: "active" }); };
export const set_agent_reports_to = async (id: string, reports_to: string) => { setState((d) => { const a = d.agents.find((x) => x.id === id); if (a) a.reports_to = reports_to; return d; }); touch(); return ok({ reports_to }); };
/** Buy overtime for ONE agent (R6 §5.4) — rolls over; a transaction + Paid invoice are added. */
export const buy_overtime = async (id: string, package_key: string) => {
  const rcpt = receiptNo();
  setState((d) => {
    const a = d.agents.find((x) => x.id === id); const pkg = d.config.overtime_packages.find((p) => p.key === package_key);
    if (!a || !pkg) return d;
    a.overtime_credits = (a.overtime_credits ?? 0) + pkg.credits;
    txRow(d, "overtime", a, pkg.credits, pkg.price);
    d.invoices.unshift({ id: nextInvoiceNo(d), type: "installation", period: { ar: `وقت إضافي · ${a.name.ar}`, en: `Overtime · ${a.name.en}` }, date: d.config.now.slice(0, 10), amount: pkg.price, status: "paid", receipt: rcpt, paid_on: d.config.now.slice(0, 10), method: "•••• " + d.subscription.card.last4 });
    return d;
  });
  touch(); const s = getState(); const a = s.agents.find((x) => x.id === id); return ok({ overtime_credits: a?.overtime_credits ?? 0, credits: s.config.overtime_packages.find((p) => p.key === package_key)?.credits ?? 0, receipt: rcpt });
};
/** AI Credits page (R6 §4) — never pools allowances; exposes per-agent used/allowance/overtime/daily + transactions. */
export const get_ai_credits = () => {
  const s = getState();
  const agentsLine = computePayLines(s).find((l) => l.kind === "agents");
  const rows = s.agents.filter((a) => a.is_hired).map((a) => ({
    id: a.id, name: a.name, core_name: a.core_name, plan_key: a.hired_plan_key ?? "on_call", works_in: a.works_in, status: a.status ?? "active",
    used: agentUsed(a), allowance: a.cycle_allowance ?? agentAllowance(a, s.config, a.hired_plan_key ?? "on_call"),
    overtime: a.overtime_credits ?? 0, daily: a.usage_daily ?? [],
  }));
  const used_total = rows.reduce((n, r) => n + r.used, 0);
  const allowance_total = rows.reduce((n, r) => n + r.allowance, 0);
  const overtime_total = rows.reduce((n, r) => n + r.overtime, 0);
  // The AI-agents cycle (R6 §2.6) — separate from the subscription. days_left reads from config.today.
  const cyc = s.config.agent_cycle;
  const dayMs = 86400000;
  const days_left = Math.round((new Date(cyc.renews + "T00:00:00").getTime() - new Date(s.config.today + "T00:00:00").getTime()) / dayMs);
  return ok({
    monthly_amount: agentsLine?.amount ?? 0, agent_count: rows.length,
    renews_on: cyc.renews, days_left,
    used_total, allowance_total, overtime_total,
    cycle_start: cyc.start, cycle_end: cyc.end, today: s.config.today, agents: rows,
    copilots: s.copilots.filter((c) => (c.bought.standard + c.bought.premium) > 0).map((c) => copilotView(s, c)),
  });
};

// ===== Senaiy Copilot (U4b) — one Copilot across the plan =====
const copilotPrice = (c: StoreState["copilots"][number]) => c.bought.standard * (c.levels.find((l) => l.key === "standard")?.price ?? 0) + c.bought.premium * (c.levels.find((l) => l.key === "premium")?.price ?? 0);
const copilotMonthlyCredits = (c: StoreState["copilots"][number]) => c.bought.standard * (c.levels.find((l) => l.key === "standard")?.credits ?? 0) + c.bought.premium * (c.levels.find((l) => l.key === "premium")?.credits ?? 0);
function copilotView(_s: StoreState, c: StoreState["copilots"][number]) {
  const bought = c.bought.standard + c.bought.premium;
  return {
    ...c, bought_total: bought,
    monthly_price: Math.round(copilotPrice(c) * 100) / 100, monthly_credits: copilotMonthlyCredits(c),
    cycle_allowance: c.cycle_allowance ?? 0, assigned: c.seats.length,
  };
}
export const list_copilots = () => {
  const s = getState();
  return ok({ copilots: s.copilots.map((c) => copilotView(s, c)), cycle: s.config.agent_cycle, today: s.config.today, users: s.config.client_users, user_count: s.subscription.client.users });
};
export const get_copilot = (id: string) => { const s = getState(); const c = s.copilots.find((x) => x.id === id); return ok({ copilot: c ? copilotView(s, c) : null, cycle: s.config.agent_cycle, today: s.config.today, users: s.config.client_users, user_count: s.subscription.client.users }); };
/** Buy or change Copilot seats (U4 §5.3). More seats = pay the prorated difference now (or next invoice). */
export const buy_copilot_seats = async (id: string, standard: number, premium: number, pay_mode: "now" | "next_invoice" = "now") => {
  const rcpt = receiptNo();
  setState((d) => {
    const c = d.copilots.find((x) => x.id === id); if (!c) return d;
    const oldPrice = copilotPrice(c), oldCredits = copilotMonthlyCredits(c), oldAllow = c.cycle_allowance ?? 0;
    c.bought = { standard, premium };
    const diff = copilotPrice(c) - oldPrice;
    const addCredits = prorateAgentCredits(copilotMonthlyCredits(c) - oldCredits);
    c.cycle_allowance = Math.max(0, oldAllow + addCredits);
    // Keep only as many assigned seats as bought, per level.
    (["standard", "premium"] as const).forEach((lv) => { let kept = 0; c.seats = c.seats.filter((st) => st.level !== lv || ++kept <= c.bought[lv]); });
    const charge = prorateAgent(diff);
    if (charge > 0) {
      const onNext = pay_mode === "next_invoice";
      d.invoices.unshift({ id: nextInvoiceNo(d), type: "installation", period: { ar: "مقاعد سِنائي كوبايلوت", en: "Senaiy Copilot seats" }, date: onNext ? d.subscription.next_billing : d.config.now.slice(0, 10), amount: charge, status: onNext ? "due" : "paid", ...(onNext ? {} : { receipt: rcpt, paid_on: d.config.now.slice(0, 10), method: "•••• " + d.subscription.card.last4 }) });
    }
    return d;
  });
  touch(); return ok({ receipt: rcpt });
};
export const assign_copilot_seat = async (id: string, user: string, level: "standard" | "premium") => { setState((d) => { const c = d.copilots.find((x) => x.id === id); if (c && !c.seats.some((s) => s.user === user)) c.seats.push({ user, level }); return d; }); touch(); return ok({}); };
export const remove_copilot_seat = async (id: string, user: string) => { setState((d) => { const c = d.copilots.find((x) => x.id === id); if (c) c.seats = c.seats.filter((s) => s.user !== user); return d; }); touch(); return ok({}); };
export const buy_copilot_overtime = async (id: string, package_key: string) => {
  const rcpt = receiptNo();
  setState((d) => {
    const c = d.copilots.find((x) => x.id === id); const pkg = d.config.copilot_overtime_packages.find((p) => p.key === package_key);
    if (!c || !pkg) return d;
    c.overtime = (c.overtime ?? 0) + pkg.credits;
    d.invoices.unshift({ id: nextInvoiceNo(d), type: "installation", period: { ar: "وقت إضافي · كوبايلوت", en: "Overtime · Copilot" }, date: d.config.now.slice(0, 10), amount: pkg.price, status: "paid", receipt: rcpt, paid_on: d.config.now.slice(0, 10), method: "•••• " + d.subscription.card.last4 });
    return d;
  });
  touch(); return ok({ receipt: rcpt });
};
export const cancel_copilot = async (id: string) => { setState((d) => { const c = d.copilots.find((x) => x.id === id); if (c) c.cancel_on = d.config.agent_cycle.renews; return d; }); touch(); return ok({}); };
export const keep_copilot = async (id: string) => { setState((d) => { const c = d.copilots.find((x) => x.id === id); if (c) delete c.cancel_on; return d; }); touch(); return ok({}); };

// ===== Marketplace =====
export const list_marketplace = (filter?: string, subscribed?: boolean) => {
  const s = getState();
  let items = s.marketplace;
  if (filter && filter !== "all") items = items.filter((m) => m.group === filter || (filter === "packages" && m.group !== "addon") || (filter === "addons" && m.group === "addon"));
  if (subscribed !== undefined) items = items.filter((m) => m.subscribed === subscribed);
  const groups: Record<string, typeof items> = {};
  items.forEach((m) => { (groups[m.group] ||= []).push(m); });
  return ok({ groups });
};
export const add_marketplace_item = async (id: string) => { setState((d) => { const m = d.marketplace.find((x) => x.id === id); if (m) m.subscribed = true; return d; }); touch(); const s = getState(); return ok({ pay_lines: computePayLines(s), monthly_total: monthlyTotal(s) }); };
export const list_catalog_apps = () => ok({ apps: getState().catalog_apps });
export const list_recommended = () => {
  const s = getState();
  const rec = s.config.recommended;
  const pick = (ids: string[]) => ids.map((id) => s.marketplace.find((m) => m.id === id)).filter((m): m is NonNullable<typeof m> => !!m && !m.subscribed);
  return ok({ packages: pick(rec.packages), addons: pick(rec.addons) });
};

// ===== Implementation step flow (patch v1.2 §3) =====
/** Implementation items + progress + the client's first your-turn item (S2 §2). Integrations count as one. */
export const get_implementation = () => {
  const s = getState();
  const items = s.impl_items.map((it) => ({ ...it, status: itemStatus(it.type as ImplItemType, it.phases), phase_defs: ITEM_PHASES[it.type as ImplItemType] }));
  const nonInt = items.filter((i) => i.type !== "integration");
  const ints = items.filter((i) => i.type === "integration");
  const total = nonInt.length + (ints.length ? 1 : 0);
  const done = nonInt.filter((i) => i.status === "done").length + (ints.length && ints.every((i) => i.status === "done") ? 1 : 0);
  const your_turn = items.find((i) => i.status === "your_turn") ?? null;
  // Every item's client-owned phases done → the BRD's answers are all in.
  const answersIn = items.every((it) => it.phase_defs.every((p, i) => p.owner !== "client" || it.phases[i] === "done"));
  // B3 §4 — the two bars + states.
  const prog = obProgress(s);
  const nextApp = flattenOnboarding(s).find((f) => f.q.kind !== "readonly" && !f.q.optional && !obAnswered(s, f.aid));
  const testing = s.impl_steps.find((st) => st.status === "your_turn" && st.phase === "testing");
  return ok({ items, progress: { done, total }, your_turn, answers_in: answersIn,
    answers: prog.answers, team: prog.team, all_answered: prog.all_answered, next_aid: nextApp?.aid,
    testing: testing ? { key: testing.key, name: testing.name } : null });
};
/** The client's two implementation documents (S2 §2.5): the BRD + release notes (one per published app). */
export const get_impl_docs = () => {
  const s = getState();
  const items = s.impl_items.map((it) => ({ ...it, status: itemStatus(it.type as ImplItemType, it.phases), phase_defs: ITEM_PHASES[it.type as ImplItemType] }));
  const answersIn = items.every((it) => it.phase_defs.every((p, i) => p.owner !== "client" || it.phases[i] === "done"));
  const brd_status = s.impl_brd.approved ? "approved" : s.impl_brd.comment ? "changes" : answersIn ? "ready" : "draft";
  // Release notes: one per app whose Go-live phase is done.
  const dates: Record<string, string> = { "ii-crm": "2026-09-20", "ii-ticket": "2026-10-15", "ii-content": "2026-10-18" };
  const releases = items.filter((it) => it.type === "app" && it.status === "done").map((it) => ({ id: it.id, name: it.name, version: 1, date: dates[it.id] ?? s.config.today, logo_key: it.logo_key }));
  return ok({ brd_status, brd_comment: s.impl_brd.comment, brd_approved_at: s.impl_brd.approved_at, releases });
};
export const approve_brd = async () => { setState((d) => { d.impl_brd = { approved: true, approved_at: d.config.today }; return d; }); touch(); return ok({}); };
export const request_brd_changes = async (comment: string) => { setState((d) => { d.impl_brd = { comment }; return d; }); touch(); return ok({}); };

// ===== Implementation workspace (I4) — the client sets up their real apps module by module =====
const implKey = (app: string, module: string) => `${app}:${module}`;
const implCreditPct = (s: StoreState) => { const total = s.wallet.monthly_grant + s.wallet.topup_coins_added; return total ? Math.round((coinsAvailable(s) / total) * 100) : 0; };
/** Every agent action ("Set it up for me", a file brought in, a generated condition) spends 3% of the credit. */
const implSpend = (d: StoreState) => {
  const total = d.wallet.monthly_grant + d.wallet.topup_coins_added;
  d.ledger.push({ id: uid("cr"), date: d.config.today, app_id: "", request_label: { ar: "تخصيص التنفيذ", en: "Implementation customization" }, coins: Math.max(1, Math.round(total * 0.03)) });
};
/** Advance the active cursor to the next not-done, not-skipped step in the single plan journey. */
const advanceCurrent = (d: StoreState) => {
  const seq = planSequence();
  const doneSet = new Set(d.implementation.done), skipSet = new Set(d.implementation.skipped);
  const idx = seq.findIndex(({ app, step }) => app.key === d.implementation.current_app && step.key === d.implementation.current_module);
  for (let i = idx + 1; i < seq.length; i++) {
    const k = implKey(seq[i].app.key, seq[i].step.key);
    if (!doneSet.has(k) && !skipSet.has(k)) { d.implementation.current_app = seq[i].app.key; d.implementation.current_module = seq[i].step.key; return; }
  }
};
export const get_impl_state = () => { const s = getState(); return ok({ ...s.implementation, credit_pct: implCreditPct(s) }); };
export const impl_records = (app: string, module: string) => ok({ rows: getState().implementation.records[implKey(app, module)] ?? [] });
export const impl_add_records = async (app: string, module: string, rows: Record<string, string>[], source: ImplSource) => {
  setState((d) => {
    const key = implKey(app, module);
    const list = (d.implementation.records[key] ??= []);
    const now = Date.now();
    rows.forEach((data, i) => list.push({ id: uid("rec"), created_at: now + i, source, data }));
    if (source === "senaiy-draft" || source === "upload") implSpend(d);
    return d;
  });
  touch(); return impl_records(app, module);
};
export const impl_setup_for_me = async (app: string, module: string, rows: Record<string, string>[]) => impl_add_records(app, module, rows, "senaiy-draft");
export const impl_undo = async (app: string, module: string, n: number) => {
  setState((d) => { const key = implKey(app, module); const list = d.implementation.records[key]; if (list) list.splice(Math.max(0, list.length - n)); return d; });
  touch(); return impl_records(app, module);
};
export const impl_spend_credit = async () => { setState((d) => { implSpend(d); return d; }); touch(); return ok({}); };
/** "Keep all" — the client keeps the Senaiy drafts, so they lose the "Suggested" chip (become plain records). */
export const impl_keep_drafts = async (app: string, module: string) => {
  setState((d) => { const list = d.implementation.records[implKey(app, module)]; if (list) list.forEach((r) => { if (r.source === "senaiy-draft") r.source = "screen"; }); return d; });
  touch(); return impl_records(app, module);
};
/** I12 §5.2 — Save & next: every Draft in this module becomes a real record, then the module is marked done. */
export const impl_save_module = async (app: string, module: string) => {
  await impl_keep_drafts(app, module);
  return impl_mark_done(app, module);
};
/** I12 §7 — Test mode snapshot/restore: replace records + paid items (the test copy is thrown away on exit). */
export const impl_restore_snapshot = async (snap: { records: Record<string, ImplRecord[]>; items: ImplPaidItem[] }) => {
  setState((d) => { d.implementation.records = structuredClone(snap.records); d.implementation.items = structuredClone(snap.items); return d; });
  touch(); return ok({});
};
export const impl_mark_done = async (app: string, module: string) => {
  setState((d) => {
    const key = implKey(app, module);
    if (!d.implementation.done.includes(key)) d.implementation.done.push(key);
    d.implementation.skipped = d.implementation.skipped.filter((k) => k !== key);
    if (key === implKey(d.implementation.current_app, d.implementation.current_module)) advanceCurrent(d);
    return d;
  });
  touch(); return get_impl_state();
};
export const impl_mark_skipped = async (app: string, module: string) => {
  setState((d) => {
    const key = implKey(app, module);
    if (!d.implementation.skipped.includes(key)) d.implementation.skipped.push(key);
    d.implementation.done = d.implementation.done.filter((k) => k !== key);
    if (key === implKey(d.implementation.current_app, d.implementation.current_module)) advanceCurrent(d);
    return d;
  });
  touch(); return get_impl_state();
};
export const impl_see_plan = async () => { setState((d) => { d.implementation.plan_seen = true; d.implementation.started = true; return d; }); touch(); return ok({}); };
export const impl_start = async () => { setState((d) => { d.implementation.started = true; return d; }); touch(); return ok({}); };
/** I13 §3.5/§7 — phase 1 finished: persist the answers, then materialise a Senaiy draft set for EVERY setup
 *  module (so phase 2 opens non-empty), and open phase 2 on the first module. */
export const impl_finish_phase1 = async (answers?: Phase1Answers) => {
  setState((d) => {
    const im = d.implementation;
    im.phase1_done = true; im.started = true; im.plan_seen = true;  // skip the old plan card — phase 1 replaced it
    if (answers) { im.phase1_answers = answers; im.phase1_systems = answers.tools ?? []; }
    // Build drafts for each setup module from the answers (skip modules the client already filled).
    const a = answers ?? im.phase1_answers;
    if (a) {
      const now = Date.now();
      const put = (k: string, rows: Record<string, string>[]) => { im.records[k] = rows.map((data, i) => ({ id: uid("rec"), created_at: now + i, source: "senaiy-draft" as const, data })); };
      for (const [key, make] of Object.entries(DRAFT_SEEDS)) {
        const [app, module] = key.split(":");
        const k = implKey(app, module);
        if ((im.records[k] ?? []).length > 0) continue;
        put(k, make(a).rows);
      }
      // Any other SETUP module the plan has a static draft for (I13 §7.2 — never empty).
      for (const { app, step } of planSequence()) {
        const k = implKey(app.key, step.key);
        if (isDataModule(app.key, step.key) || (im.records[k] ?? []).length > 0 || !step.draft?.length) continue;
        put(k, step.draft.map((d) => ({ name: d.en })));
      }
    }
    return d;
  });
  touch(); return get_impl_state();
};
/** I13 §3.1 — prototype control: a real restart. Clears the Senaiy drafts + progress + answers so phase 1 can
 *  rebuild from scratch, and reopens at Sayr › Organization Units. */
export const impl_restart_phase1 = async () => {
  setState((d) => {
    const im = d.implementation;
    im.phase1_done = false; im.phase1_answers = undefined; im.phase1_systems = [];
    im.done = []; im.skipped = [];
    im.current_app = "sayr-studio"; im.current_module = "org_units";
    for (const k of Object.keys(im.records)) im.records[k] = (im.records[k] ?? []).filter((r) => r.source !== "senaiy-draft");
    return d;
  });
  touch(); return get_impl_state();
};
export const impl_warn_credit = async () => { setState((d) => { d.implementation.low_credit_warned = true; return d; }); touch(); return ok({}); };

/* ═══════════════════════ I10 — Connections, data & team hours ═══════════════════════
 * The client connects systems and moves their old data THEMSELVES, for free (it is part of what they paid). Our
 * team only steps in when the client books TEAM HOURS (5/10-hour packages, priced from SaaS Pricing Management).
 * No item ever blocks Done / Skip / Publish. */
const defaultCardLast4 = (d: StoreState, cardId?: string) => {
  const cards = d.billing_settings.cards;
  const c = (cardId && cards.find((x) => x.id === cardId)) || cards.find((x) => x.is_default) || cards[0];
  return c?.last4 ?? d.subscription.card.last4;
};
/** Readable label per "Get our team's help" topic (I10 §3.1). */
export const TEAM_TOPIC_LABEL: Record<string, Loc> = {
  connect_system: { ar: "ربط نظام", en: "Connect a system" },
  move_data: { ar: "نقل بيانات قديمة", en: "Move old data" },
  setup_module: { ar: "إعداد وحدة معي", en: "Set up a module with me" },
  something_else: { ar: "شيء آخر", en: "Something else" },
};

export const get_impl_items = () => ok({ items: getState().implementation.items });
/** Team hours balance (I10 §4) — bought total, used by the team, what's left, and the 12-month validity. */
export const get_team_hours = () => {
  const t = getState().team_hours;
  return ok({ bought: t.bought, used: t.used, left: Math.round((t.bought - t.used) * 10) / 10, valid_until: t.valid_until });
};
export const impl_set_old_data = async (answer: "spreadsheets" | "system" | "fresh") => {
  setState((d) => { d.implementation.old_data_answer = answer; return d; }); touch(); return ok({});
};
/** Add a catalogue connection (free, I10 §2.2) — it lands on "needs setup"; the client configures it + tests it. */
export const impl_add_connection = async (providerKey: string) => {
  const c = connectorByKey(providerKey);
  const item: ImplPaidItem = { id: uid("ii"), kind: "connection", name: c ? c.name : { ar: providerKey, en: providerKey }, provider_key: providerKey, status: "needs_setup", created_at: Date.now() };
  setState((d) => { if (!d.implementation.items.some((x) => x.provider_key === providerKey)) d.implementation.items.push(item); return d; });
  touch(); return ok({ id: item.id });
};
/** The client finished the provider's setup form + "Test connection" (I10 §2.2) → connected (goes live on publish). */
export const impl_connection_connected = async (id: string) => {
  setState((d) => { const it = d.implementation.items.find((x) => x.id === id || x.provider_key === id); if (it && it.status === "needs_setup") it.status = "connected"; return d; });
  touch(); return get_impl_items();
};
/** Add a data import (free, I10 §2.3) — moves on publish. The first-50 `sample` rows go into the module now so the
 * list is never "Total N" with no rows (I9 §3 kept). */
export const impl_add_data_import = async (opts: { app: string; module: string; name: Loc; rows: number; sample?: Record<string, string>[] }) => {
  const item: ImplPaidItem = { id: uid("ii"), kind: "data", name: opts.name, status: "moves_at_publish", app: opts.app, module: opts.module, rows: opts.rows, created_at: Date.now() };
  setState((d) => {
    d.implementation.items.push(item);
    if (opts.sample?.length) { const key = implKey(opts.app, opts.module); const list = (d.implementation.records[key] ??= []); const now = Date.now(); opts.sample.forEach((data, i) => list.push({ id: uid("rec"), created_at: now + i, source: "sample", data })); }
    return d;
  });
  touch(); return ok({ id: item.id });
};
/** Buy team hours (5 or 10, I10 §3.2) — one package receipt in Billing → Payments; 12-month validity from the
 * first purchase. The price is read from SaaS Pricing Management (teamHoursPrice) — never hardcoded. */
export const buy_team_hours = async (hours: number, cardId?: string) => {
  setState((d) => {
    const last4 = defaultCardLast4(d, cardId);
    if (!d.team_hours.valid_until || d.team_hours.bought === 0) d.team_hours.valid_until = addDays(d.config.today, 365);
    d.team_hours.bought = Math.round((d.team_hours.bought + hours) * 10) / 10;
    d.invoices.unshift({
      id: nextInvoiceNo(d), type: "installation",
      period: { ar: `ساعات الفريق · ${hours} ساعات`, en: `Team hours · ${hours} hours` },
      date: d.config.today, amount: teamHoursPrice(hours), status: "paid", receipt: receiptNo(), paid_on: d.config.today, method: "•••• " + last4,
    });
    return d;
  });
  touch(); return get_team_hours();
};
/** Book a team-help session (I10 §3) — creates a linked Help request + Session and marks the related connector /
 * data item "our team is on it". `slot` is "YYYY-MM-DD|HH:MM". */
export const book_team_session = async (opts: { topic: string; message: string; moduleKey?: string; itemId?: string; providerKey?: string; requestId?: string; slot: string }) => {
  const [day, time] = opts.slot.split("|");
  const topicLabel = TEAM_TOPIC_LABEL[opts.topic] ?? { ar: opts.topic, en: opts.topic };
  const msg = opts.message.trim();
  const title: Loc = { ar: msg || topicLabel.ar, en: msg || topicLabel.en };
  // Booking from an existing request (I11 §2.4) links the session to it; otherwise a new Team-help request is made.
  let reqId = opts.requestId;
  if (!reqId) {
    const res = await create_request({
      subject: { ar: `مساعدة الفريق · ${topicLabel.ar}`, en: `Team help · ${topicLabel.en}` },
      category: "implementation", type: opts.topic, what: { ar: msg, en: msg },
      impl_module: opts.moduleKey, session_topic: title, session_slot: opts.slot,
    });
    reqId = res.id;
  }
  const sid = uid("s");
  setState((d) => {
    d.sessions.unshift({ id: sid, title, date: `${day} ${time}`, duration_min: 120, person: "Ahmad Al-Rashid", with_people: ["Ahmad Al-Rashid"], status: "confirmed", request_id: reqId, hours_used: 0 });
    if (opts.requestId) { const r = d.support_requests.find((x) => x.id === opts.requestId); if (r) { r.session_slot = opts.slot; r.session_topic = title; } }
    const it = d.implementation.items.find((x) =>
      (opts.itemId && x.id === opts.itemId) ||
      (opts.providerKey && x.provider_key === opts.providerKey) ||
      (opts.moduleKey && x.app && x.module && implKey(x.app, x.module) === opts.moduleKey));
    if (it) { it.status = "team_on_it"; it.request_id = reqId; it.session_date = `${day} ${time}`; }
    return d;
  });
  const th = getState().team_hours; const left = Math.round((th.bought - th.used) * 10) / 10;
  touch(); return ok({ request_id: reqId, session_id: sid, date: `${day} ${time}`, time, left });
};
/** A "Request a system" (off-catalogue connection, I11 §2.4) → a Help request, type new_connection. */
export const request_system = async (opts: { name: string; link?: string; what?: string; moduleKey?: string; attachments?: string[] }) => {
  const nm = opts.name.trim();
  const detail = [opts.what?.trim(), opts.link?.trim() ? `Link: ${opts.link.trim()}` : ""].filter(Boolean).join("\n");
  const res = await create_request({
    subject: { ar: `ربط جديد · ${nm}`, en: `New connection · ${nm}` },
    category: "implementation", type: "new_connection",
    what: { ar: detail || nm, en: detail || nm }, impl_module: opts.moduleKey, attachments: opts.attachments ?? [],
  });
  return ok({ id: res.id, name: nm });
};
/** Prototype control — our team replies with an estimate on a new-connection request (I11 §2.4). */
export const pc_connection_estimate = async (id: string, hours: number) => {
  setState((d) => { const r = d.support_requests.find((x) => x.id === id); if (r) { r.hours_needed = hours; setStatus(r, "in_progress", d.config.now); } return d; });
  touch(); return ok({ id, hours });
};
/** Prototype control — publish runs: connected connections + moves_at_publish data go live; team work stays open. */
export const pc_impl_items_golive = async () => {
  setState((d) => { d.implementation.items.forEach((it) => { if (it.status === "connected" || it.status === "moves_at_publish") it.status = "live"; }); return d; });
  touch(); return get_impl_items();
};

/** Edit one record in place (I5 §6). */
export const impl_update_record = async (app: string, module: string, id: string, data: Record<string, string>) => {
  setState((d) => { const list = d.implementation.records[implKey(app, module)]; const rec = list?.find((r) => r.id === id); if (rec) rec.data = { ...rec.data, ...data }; return d; });
  touch(); return impl_records(app, module);
};
/** Delete one record (I5 §6). */
export const impl_delete_record = async (app: string, module: string, id: string) => {
  setState((d) => { const key = implKey(app, module); const list = d.implementation.records[key]; if (list) d.implementation.records[key] = list.filter((r) => r.id !== id); return d; });
  touch(); return impl_records(app, module);
};
/** Save an app's Configuration pickers (I5 §6.1). */
export const impl_save_config = async (app: string, values: Record<string, string>) => {
  setState((d) => { d.implementation.config[app] = { ...d.implementation.config[app], ...values }; return d; });
  touch(); return ok({ config: getState().implementation.config[app] ?? {} });
};
/** Ask a SolvFast expert from inside the chat (I5 §4 / I6 §3) — creates a Support request (category Implementation).
 * `topic` picks the request type; the title is the message's first line + a readable "App › Module" (never a key). */
const IMPL_TOPIC_TYPE: Record<string, string> = { question: "impl_question", integration: "impl_integration", data_migration: "impl_data", other: "impl_other" };
export const impl_ask_expert = async (moduleKey: string, message: string, topic: string, excerpt?: string, attachment?: string) => {
  const [appKey, modKey] = moduleKey.split(":");
  const a = planApp(appKey); const s = planStep(appKey, modKey);
  const type = IMPL_TOPIC_TYPE[topic] ?? "impl_question";
  const firstLine = (message.split("\n")[0] ?? "").trim().slice(0, 60) || message.trim().slice(0, 60) || `Implementation ${type}`;
  const modAr = a && s ? `${a.name.ar} › ${s.label.ar}` : moduleKey;
  const modEn = a && s ? `${a.name.en} › ${s.label.en}` : moduleKey;
  const subject: Loc = { ar: `${firstLine} · ${modAr}`, en: `${firstLine} · ${modEn}` };
  const res = await create_request({ subject, category: "implementation", type, what: { ar: message, en: message }, impl_module: moduleKey, impl_excerpt: excerpt ? { ar: excerpt, en: excerpt } : undefined, attachments: attachment ? [attachment] : [] });
  const id = res.id;
  setState((d) => { (d.implementation.expert_requests[moduleKey] ??= []).push(id); return d; });
  touch(); return ok({ id });
};
export const impl_send_for_review = async () => {
  setState((d) => {
    d.implementation.review = { status: "in_review", sent_at: d.config.today, expected_at: addDays(d.config.today, 1) };
    d.reviews.unshift({ id: uid("rv"), app_id: "__impl__", version: 0, summary: { ar: "التنفيذ · مراجعة الإطلاق", en: "Implementation · launch review" }, status: "in_review", expected_at: d.config.review_sla.change.en, expert: "Mariam S.", comments: [] });
    return d;
  });
  touch(); return ok({});
};
export const pc_impl_jump = async (app: string, module: string) => { setState((d) => { d.implementation.current_app = app; d.implementation.current_module = module; return d; }); touch(); return ok({}); };
/** Prototype control (I6 §4) — mark every remaining module done so the "ready to publish" state is reachable. */
export const pc_impl_complete_all = async () => {
  setState((d) => {
    const all = planSequence().map(({ app, step }) => `${app.key}:${step.key}`);
    const doneSet = new Set(d.implementation.done);
    all.forEach((k) => { if (!doneSet.has(k) && !d.implementation.skipped.includes(k)) d.implementation.done.push(k); });
    const last = planSequence()[planSequence().length - 1];
    d.implementation.current_app = last.app.key; d.implementation.current_module = last.step.key;
    d.implementation.review = { status: "pending" };
    return d;
  });
  touch(); return ok({});
};
export const pc_impl_reset = async () => { setState((d) => { d.implementation = freshImpl(); d.ledger = d.ledger.filter((r) => r.id !== "pc-credit" && r.request_label.en !== "Implementation customization"); return d; }); touch(); return ok({}); };
/** Prototype control (I5 §7) — simulate the SolvFast expert's decision on the launch review. */
export const pc_impl_review_decision = async (decision: "approve" | "request_changes" | "reset", notes?: { module: string; note: string }[]) => {
  setState((d) => {
    if (decision === "approve") d.implementation.review = { ...d.implementation.review, status: "live", live_at: d.config.today };
    else if (decision === "request_changes") d.implementation.review = { ...d.implementation.review, status: "changes_requested", notes: (notes ?? []).map((n) => ({ module: n.module, note: { ar: n.note, en: n.note } })) };
    else d.implementation.review = { status: "pending" };
    return d;
  });
  touch(); return ok({});
};
/** Decorate each step with gating (B1 §3.3): a step with an unmet `depends_on` is locked and names what it waits for. */
function decorateSteps(steps: StoreState["impl_steps"]) {
  const doneKeys = new Set(steps.filter((s) => s.status === "done").map((s) => s.key));
  return steps.map((s) => {
    const blockers = (s.depends_on ?? []).filter((k) => !doneKeys.has(k));
    const opensAfter = blockers.map((k) => steps.find((x) => x.key === k)?.name).filter(Boolean) as { ar: string; en: string }[];
    return { ...s, locked: blockers.length > 0, opens_after: opensAfter };
  });
}
export const get_implementation_steps = () => {
  const steps = decorateSteps(getState().impl_steps);
  const current = steps.find((s) => s.status === "your_turn"); // the first step that is the client's turn
  const doneCount = steps.filter((s) => s.status === "done").length;
  return ok({ steps, current, done_count: doneCount, total: steps.length, finished: steps.every((s) => s.status === "done") });
};
export const get_impl_step = (key: string) => {
  const steps = decorateSteps(getState().impl_steps);
  return ok({ step: steps.find((s) => s.key === key) });
};
export const answer_impl_step = async (key: string, question_id: string, answer: string[], accepted?: boolean) => {
  setState((d) => {
    const q = d.impl_steps.find((s) => s.key === key)?.questions?.find((x) => x.id === question_id);
    if (q) { q.answer = answer; if (accepted !== undefined) q.accepted = accepted; }
    return d;
  });
  touch(); return get_impl_step(key);
};
/** Change one answer (B1 §1.2) — clear it and every later question in the step, so dependents are asked again. */
export const change_impl_answer = async (key: string, question_id: string) => {
  setState((d) => {
    const step = d.impl_steps.find((s) => s.key === key); if (!step?.questions) return d;
    const idx = step.questions.findIndex((q) => q.id === question_id); if (idx < 0) return d;
    step.questions.slice(idx).forEach((q) => { q.answer = undefined; q.accepted = undefined; });
    return d;
  });
  touch(); return get_impl_step(key);
};
/** Open a Not-started step (B1 §2 "Start now"). */
export const start_impl_step = async (key: string) => {
  setState((d) => { const s = d.impl_steps.find((x) => x.key === key); if (s && s.status === "not_started") s.status = "your_turn"; return d; });
  touch(); return get_implementation_steps();
};
/** Move the matching impl_item (phase bar on the Implementation page) forward (B1 §3.2). */
function syncImplItemPhase(d: StoreState, key: string) {
  const iid = key === "omnichannel" ? "ii-omni" : `ii-${key}`;
  const item = d.impl_items.find((x) => x.id === iid);
  if (item) { const idx = item.phases.findIndex((p) => p !== "done"); if (idx >= 0) { item.phases[idx] = "done"; if (item.phases[idx + 1] === "ns") item.phases[idx + 1] = "ip"; } }
}
/** Send a step's answers to our team (B1 §3.2) → With our team; unlock the next steps whose prerequisites are met. */
export const send_impl_step_to_team = async (key: string) => {
  setState((d) => {
    const step = d.impl_steps.find((s) => s.key === key); if (!step) return d;
    step.status = "with_team"; step.phase = "configuration";
    syncImplItemPhase(d, key);
    const doneKeys = new Set(d.impl_steps.filter((s) => s.status === "done").map((s) => s.key));
    const next = d.impl_steps.find((s) => s.status === "not_started" && (s.depends_on ?? []).every((k) => doneKeys.has(k)));
    if (next) next.status = "your_turn";
    return d;
  });
  touch(); return get_implementation_steps();
};
/** All questions answered (a proposal counts as answered when accepted). */
export const impl_step_complete = (key: string): boolean => {
  const step = getState().impl_steps.find((s) => s.key === key);
  if (!step?.questions) return step?.kind !== "normal";
  return step.questions.every((q) => (q.kind === "proposal" ? q.accepted : (q.answer?.length ?? 0) > 0));
};
export const publish_impl_step = async (key: string, level: "low" | "high") => {
  setState((d) => {
    const i = d.impl_steps.findIndex((s) => s.key === key); if (i < 0) return d;
    const step = d.impl_steps[i];
    step.status = level === "high" ? "in_review" : "done";
    if (level === "high") {
      // High-risk step → a review request shown in Review Requests as "Implementation · <step>" (Phase-7 §3).
      d.reviews.unshift({ id: uid("rv"), app_id: "__impl__", version: 0, summary: { ar: `التنفيذ · ${step.name.ar}`, en: `Implementation · ${step.name.en}` }, status: "in_review", expected_at: d.config.review_sla.change.en, expert: "Mariam S.", comments: [] });
    }
    const next = d.impl_steps.find((s) => s.status === "not_started");
    if (next) next.status = "your_turn"; // a step in review never holds up the next one
    syncImplItemPhase(d, key);
    return d;
  });
  touch(); return get_implementation_steps();
};
/** Prototype (B1 §3.4): our team finished configuring → the step moves to Testing (the client's turn to try it). */
export const mark_impl_configuration_done = async (key: string) => {
  setState((d) => { const s = d.impl_steps.find((x) => x.key === key); if (s) { s.status = "your_turn"; s.phase = "testing"; } syncImplItemPhase(d, key); return d; });
  touch(); return get_implementation_steps();
};
/** The client's Testing verdict (B1 §3.4): It works → Training (with our team) then Done; Something's wrong stays in Testing. */
export const impl_testing_result = async (key: string, ok: boolean, _note?: string) => {
  setState((d) => {
    const s = d.impl_steps.find((x) => x.key === key); if (!s) return d;
    // It works → Training (with our team): a session is scheduled on Implementation, then Go-live.
    if (ok) { s.status = "with_team"; s.phase = "training"; syncImplItemPhase(d, key); }
    return d;
  });
  touch(); return get_implementation_steps();
};
/** Prototype: our team finished a With-our-team step → it becomes Testing (the client's turn). */
export const simulate_team_finished = async (key: string) => {
  setState((d) => { const s = d.impl_steps.find((x) => x.key === key); if (s) { s.status = "your_turn"; s.phase = "testing"; } return d; });
  touch(); return get_implementation_steps();
};
/** Step 12 Finish implementation → marks Go-live Done and writes the Implementation BRD to Project Documents. */
// ===== Onboarding (B3) — one question at a time, built from the plan =====
type FlatQ = { sectionKey: string; sectionLabel: Loc; app: StoreState["onboarding"][number]["apps"][number]; appIdx: number; q: StoreState["onboarding"][number]["apps"][number]["questions"][number]; aid: string };
function flattenOnboarding(s: StoreState): FlatQ[] {
  const out: FlatQ[] = [];
  s.onboarding.forEach((sec) => sec.apps.forEach((app, appIdx) => app.questions.forEach((q) => out.push({ sectionKey: sec.key, sectionLabel: sec.label, app, appIdx, q, aid: `${app.key}.${q.id}` }))));
  return out;
}
const obAnswered = (s: StoreState, aid: string) => { const a = s.ob_answers[aid]; return !!a && ((a.value?.length ?? 0) > 0 || !!a.text); };
const appDone = (s: StoreState, app: StoreState["onboarding"][number]["apps"][number]) =>
  app.questions.filter((q) => !q.optional && q.kind !== "readonly").every((q) => obAnswered(s, `${app.key}.${q.id}`));

/** Progress aligned to the Implementation items (B3 §4): client answers vs team setup, same 13 slots. */
function obProgress(s: StoreState) {
  const byKey: Record<string, StoreState["onboarding"][number]["apps"]> = {};
  s.onboarding.flatMap((sec) => sec.apps).forEach((a) => { if (a.impl_key && a.key !== "review") (byKey[a.impl_key] ??= []).push(a); });
  const slotDone = (key: string) => { const list = byKey[key]; return !!list && list.every((a) => appDone(s, a)); };
  const items = s.impl_items.map((it) => ({ ...it, status: itemStatus(it.type as ImplItemType, it.phases) }));
  const nonInt = items.filter((i) => i.type !== "integration");
  const ints = items.filter((i) => i.type === "integration");
  const total = nonInt.length + (ints.length ? 1 : 0);
  const teamDone = nonInt.filter((i) => i.status === "done").length + (ints.length && ints.every((i) => i.status === "done") ? 1 : 0);
  // Client answers: each non-golive slot with a matching onboarding app that's fully answered.
  let answersDone = 0;
  nonInt.forEach((it) => { const key = it.id === "ii-omni" ? "omnichannel" : it.id.replace("ii-", ""); if (key !== "golive" && slotDone(key)) answersDone++; });
  if (ints.length && slotDone("integrations")) answersDone++;
  const clientSlots = Object.keys(byKey).length; // slots the client can answer (no go-live)
  return { answers: { done: answersDone, total }, team: { done: teamDone, total }, all_answered: answersDone >= clientSlots };
}
export const get_onboarding = () => {
  const s = getState();
  const flat = flattenOnboarding(s);
  const firstUnanswered = flat.find((f) => f.q.kind !== "readonly" && !f.q.optional && !obAnswered(s, f.aid));
  const sections = s.onboarding.map((sec) => ({
    key: sec.key, label: sec.label,
    apps: sec.apps.map((app) => ({ key: app.key, label: app.label, logo_key: app.logo_key, addon: app.addon, done: appDone(s, app) })),
    done: sec.apps.every((app) => appDone(s, app)),
  }));
  const planLine = planSummaryLine(s);
  return ok({ sections, answers: s.ob_answers, onboarding: s.onboarding, first_unanswered: firstUnanswered?.aid, plan_line: planLine, staff: s.config.staff });
};
function planSummaryLine(s: StoreState): string {
  const subs = s.marketplace.filter((m) => m.subscribed && m.group !== "addon").map((m) => m.name.en);
  const addons = s.marketplace.filter((m) => m.subscribed && m.group === "addon").map((m) => m.name.en);
  return [...subs, ...addons, `Tier ${s.subscription.tier}`].join(" · ");
}
export const save_ob_answer = async (aid: string, value: string[], text?: string) => {
  setState((d) => { d.ob_answers[aid] = { value, ...(text !== undefined ? { text } : {}) }; return d; });
  touch(); return get_onboarding();
};
/** When an app's questions are all answered, send it to our team (its impl item → With our team). */
export const ob_app_complete = async (app_key: string) => {
  setState((d) => {
    const app = d.onboarding.flatMap((sec) => sec.apps).find((a) => a.key === app_key);
    if (!app?.impl_key) return d;
    const step = d.impl_steps.find((x) => x.key === app.impl_key);
    if (step && step.status !== "done" && step.status !== "with_team") { step.status = "with_team"; step.phase = "configuration"; syncImplItemPhase(d, app.impl_key); }
    return d;
  });
  touch(); return ok({});
};
/** Review → Send everything to our team: every answered app's item moves to With our team. */
export const ob_send_all = async () => {
  setState((d) => {
    d.onboarding.flatMap((sec) => sec.apps).forEach((app) => {
      if (!app.impl_key || app.key === "review") return;
      if (!appDone(d, app)) return;
      const step = d.impl_steps.find((x) => x.key === app.impl_key);
      if (step && step.status === "your_turn") { step.status = "with_team"; step.phase = "configuration"; syncImplItemPhase(d, app.impl_key); }
    });
    return d;
  });
  touch(); return ok({});
};

export const finish_implementation = async () => {
  setState((d) => {
    const go = d.impl_steps.find((x) => x.kind === "go_live"); if (go) go.status = "done";
    if (!d.documents.find((x) => x.group === "impl_brd")) {
      const lines = d.impl_steps
        .filter((s) => (s.questions ?? []).some((q) => (q.answer?.length ?? 0) > 0 || q.accepted))
        .map((s) => `${s.name.en}`);
      d.documents.push({ id: uid("doc"), app_id: "__impl__", group: "impl_brd", title: { ar: "مستند متطلبات التنفيذ", en: "Implementation BRD" }, body: { ar: `ملخّص خيارات التنفيذ عبر الخطوات: ${lines.join("، ")}.`, en: `A business-language summary of the implementation choices across steps: ${lines.join(", ")}.` } });
    }
    return d;
  });
  touch(); return ok({ brd: true });
};

// ===== Projects: save =====
export const save_project = async (app_id: string) => {
  setState((d) => {
    const req = d.build_requests.find((b) => b.app_id === app_id && b.status !== "published");
    if (req) req.unsaved_changes = false;
    const app = d.apps.find((a) => a.id === app_id);
    d.versions.unshift({ id: uid("v"), app_id, number: (app?.version ?? 0), author: "Zeina Mohamed", datetime: nowStr(), summary: { ar: "نسخة محفوظة", en: "Saved version" }, is_live: false, kind: "saved" });
    if (app && app.status === "published_changes_saved") { /* stays */ }
    return d;
  });
  touch(); return ok({ saved: true });
};

// ===== System =====
export const get_launcher = () => ok({ launcher: getState().launcher, apps: getState().system_apps });
export const get_system_app = (app_id: string) => ok({ app: getState().system_apps.find((a) => a.id === app_id) });

/** Senaiy Agentic System — AI Agents Logs (R6 §7). Seeded conversations + older filler so the list paginates. */
export const get_agent_logs = (agent_id?: string, user?: string) => {
  const s = getState();
  const hired = s.agents.filter((a) => a.is_hired);
  const nameOf = (aid: string) => hired.find((a) => a.id === aid)?.name ?? { ar: aid, en: aid };
  // Older filler entries (no full conversation) so the list is long enough to page, per §7.4.
  const CH = ["whatsapp", "email", "ticket"] as const;
  const filler = hired.flatMap((a) =>
    Array.from({ length: 16 }).map((_, i) => ({
      id: `old-${a.id}-${i}`, agent_id: a.id, agent: nameOf(a.id), user: "Nora Al-Harbi",
      request: { ar: "طلب سابق", en: "Earlier request" }, action: { ar: "إجراء سابق", en: "Earlier action" },
      credits: 6 + (i % 5), status: "success" as const, channel: CH[i % 3], time: `2026-10-${String(28 - (i % 20)).padStart(2, "0")} ${String(9 + (i % 8)).padStart(2, "0")}:00`,
      response: { ar: "—", en: "—" }, output: { ar: "—", en: "—" }, turns: [],
    })),
  );
  const all = [...s.agent_logs, ...filler];
  const filtered = all.filter((r) => (!agent_id || r.agent_id === agent_id) && (!user || r.user === user));
  const rows = filtered.map((r) => ({
    id: r.id, agent_id: r.agent_id, agent: nameOf(r.agent_id), user: r.user,
    request: r.request, action: r.action, credits: r.credits, status: r.status, time: r.time,
    channel: "channel" in r ? r.channel : undefined, fail_reason: "fail_reason" in r ? r.fail_reason : undefined,
    response: r.response, output: r.output, output_table: "output_table" in r ? r.output_table : undefined, turns: r.turns,
  }));
  const users = Array.from(new Set(all.map((r) => r.user)));
  return ok({ rows, agents: hired.map((a) => ({ id: a.id, name: a.name })), users });
};
export const get_conversation = (log_id: string) => {
  const log = getState().agent_logs.find((l) => l.id === log_id);
  const agent = log ? getState().agents.find((a) => a.id === log.agent_id) : undefined;
  return ok({ log, agent: agent ? { id: agent.id, name: agent.name } : undefined });
};
