import type { ComponentType } from "react";
import { AlertTriangle, CreditCard, Wrench, FolderGit2, Bot, Database, KeyRound, HelpCircle } from "lucide-react";
import type { Priority, SlaTier, SupportPackage, SupportRequest } from "@/data/types";
import { packagesAppsMonthly, SAR } from "@/lib/billing";

/**
 * Support catalogue + SLA engine (R4). Data, not UI. The same field table drives the New-request Details form AND
 * the request page's "What you sent", so they can never drift. The SLA timers count operating hours only.
 */
export const PRIORITIES: Priority[] = ["urgent", "high", "medium", "low"];
export const PRIORITY_DOT: Record<Priority, string> = { urgent: "bg-destructive", high: "bg-orange-500", medium: "bg-warning", low: "bg-success" };
export const PRIORITY_EDGE: Record<Priority, string> = { urgent: "border-s-destructive", high: "border-s-orange-500", medium: "border-s-warning", low: "border-s-success" };

export interface SupportCategory { key: string; icon: ComponentType<{ className?: string }>; types: string[] }
export const CATEGORIES: SupportCategory[] = [
  { key: "technical", icon: AlertTriangle, types: ["not_working", "error_message", "slow", "data_wrong"] },
  { key: "billing", icon: CreditCard, types: ["impl_hours", "invoice_question", "billing_details", "change_tier"] },
  { key: "implementation", icon: Wrench, types: ["extra_session", "change_step", "training"] },
  { key: "projects_sewar", icon: FolderGit2, types: ["help_project", "publish_mobile", "connect_integration"] },
  { key: "ai_agents", icon: Bot, types: ["new_custom_agent", "change_agent"] },
  { key: "data", icon: Database, types: ["import_data", "export_data", "correct_records"] },
  { key: "access", icon: KeyRound, types: ["cant_sign_in", "permission_problem", "more_users"] },
  { key: "something_else", icon: HelpCircle, types: ["question", "suggestion"] },
];
export const categoryOf = (type: string) => CATEGORIES.find((c) => c.types.includes(type))?.key ?? "technical";

export type FieldKind = "app" | "project" | "version" | "text" | "textarea" | "upload" | "hours" | "schedule" | "subject" | "details";
export interface FieldDef { key: string; kind: FieldKind; required?: boolean }

const DEVICE_ISSUE: FieldDef[] = [
  { key: "app", kind: "app", required: true },
  { key: "what", kind: "textarea", required: true },
  { key: "attachments", kind: "upload" },
];
const EXPERT: FieldDef[] = [
  { key: "project", kind: "project", required: true },
  { key: "version", kind: "version" },
  { key: "what", kind: "textarea", required: true },
];
const OTHERS: FieldDef[] = [
  { key: "subject", kind: "subject", required: true },
  { key: "what", kind: "details", required: true },
  { key: "attachments", kind: "upload" },
];

export const FIELDS_BY_TYPE: Record<string, FieldDef[]> = {
  not_working: DEVICE_ISSUE, error_message: DEVICE_ISSUE, slow: DEVICE_ISSUE, data_wrong: DEVICE_ISSUE,
  impl_hours: [{ key: "hours_needed", kind: "hours", required: true }, { key: "what_for", kind: "textarea", required: true }],
  extra_session: [{ key: "session_topic", kind: "text", required: true }, { key: "session_slot", kind: "schedule" }],
  help_project: EXPERT, connect_integration: EXPERT, publish_mobile: EXPERT,
};
/** "A new custom agent" uses the Senaiy requirements questions; "change_agent" uses the generic form
 * (the client names which agent), so it is NOT in AGENT_TYPES. */
export const AGENT_TYPES = ["new_custom_agent"];
export const fieldsForType = (type: string): FieldDef[] => AGENT_TYPES.includes(type) ? [] : (FIELDS_BY_TYPE[type] ?? OTHERS);

/** Price of a support tier at the client's subscription tier (R4 §4). */
export function supportTierPrice(t: SlaTier, tier: number): number {
  const base = packagesAppsMonthly(tier);
  return Math.round(Math.max(t.pct * base, t.min_usd * SAR) * 100) / 100;
}
/** The monthly SAR for a package: 0 when included, else via its matching SlaTier. */
export function packagePrice(pkg: SupportPackage, tiers: SlaTier[], tier: number): number {
  if (pkg.included || !pkg.tier_key) return 0;
  const t = tiers.find((x) => x.key === pkg.tier_key);
  return t ? supportTierPrice(t, tier) : 0;
}

// ---------- SLA timers — operating hours only (Sun–Thu, 09:00–18:00) ----------
const DAY_START = 9 * 60, DAY_END = 18 * 60, DAY_MIN = DAY_END - DAY_START;
const dt = (s: string) => new Date(s.replace(" ", "T"));
const isWeekend = (d: Date) => d.getDay() === 5 || d.getDay() === 6; // Fri, Sat
const minuteOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** Parse an SLA target string: "30m" · "4h" · "1d"/"3d" (one business day = 9 operating hours). */
export function parseTarget(s: string): number {
  const m = /^(\d+)([mhd])$/.exec(s.trim());
  if (!m) return 0;
  const n = Number(m[1]);
  return m[2] === "m" ? n : m[2] === "h" ? n * 60 : n * DAY_MIN;
}

function startOfNextWindow(d: Date): Date {
  const c = new Date(d);
  if (isWeekend(c) || minuteOfDay(c) >= DAY_END) { // jump to next day 09:00
    do { c.setDate(c.getDate() + 1); } while (isWeekend(c));
    c.setHours(9, 0, 0, 0);
  } else if (minuteOfDay(c) < DAY_START) {
    c.setHours(9, 0, 0, 0);
  }
  return c;
}
/** Add operating minutes to a start time, walking only Sun–Thu 09:00–18:00. */
export function addBusinessMinutes(start: string, minutes: number): Date {
  let c = startOfNextWindow(dt(start));
  let left = minutes;
  while (left > 0) {
    const leftToday = DAY_END - minuteOfDay(c);
    if (left <= leftToday) { c = new Date(c.getTime() + left * 60000); left = 0; }
    else { left -= leftToday; do { c.setDate(c.getDate() + 1); } while (isWeekend(c)); c.setHours(9, 0, 0, 0); }
  }
  return c;
}
/** Operating minutes between two times (0 if b ≤ a). */
export function businessMinutesBetween(a: Date, b: Date): number {
  if (b <= a) return 0;
  let total = 0;
  const c = startOfNextWindow(new Date(a));
  if (c >= b) return 0;
  while (c < b) {
    const dayEnd = new Date(c); dayEnd.setHours(18, 0, 0, 0);
    const segEnd = b < dayEnd ? b : dayEnd;
    total += Math.max(0, (segEnd.getTime() - c.getTime()) / 60000);
    // next window
    do { c.setDate(c.getDate() + 1); } while (isWeekend(c));
    c.setHours(9, 0, 0, 0);
  }
  return Math.round(total);
}

export type TimerState = "on_track" | "at_risk" | "breached" | "met" | "missed" | "paused";
export interface Timer { due: Date; state: TimerState }
export interface SlaTimers { first: Timer; every: Timer | null; resolution: Timer }

const OPEN = ["new", "in_progress", "waiting_for_you"];
export const OPEN_STATUSES = OPEN;

function runningState(now: Date, due: Date, target: number): TimerState {
  const rem = businessMinutesBetween(now, due);
  if (due <= now) return "breached";
  if (rem <= 0.2 * target) return "at_risk";
  return "on_track";
}

/** Compute the three SLA timers for a request against its current package and the mock "now". */
export function slaTimers(req: SupportRequest, pkg: SupportPackage, nowStr: string): SlaTimers {
  const now = dt(nowStr);
  const tg = pkg.targets[req.priority];
  const paused = req.status === "waiting_for_you";
  const open = OPEN.includes(req.status);

  // First response
  const firstTarget = parseTarget(tg.first);
  const firstDue = addBusinessMinutes(req.created, firstTarget);
  let first: Timer;
  if (req.first_response_at) first = { due: firstDue, state: dt(req.first_response_at) <= firstDue ? "met" : "missed" };
  else if (paused) first = { due: firstDue, state: "paused" };
  else first = { due: firstDue, state: runningState(now, firstDue, firstTarget) };

  // Resolution
  const resTarget = parseTarget(tg.resolution);
  const resDue = addBusinessMinutes(req.created, resTarget);
  let resolution: Timer;
  if (!open) resolution = { due: resDue, state: "met" };
  else if (paused) resolution = { due: resDue, state: "paused" };
  else resolution = { due: resDue, state: runningState(now, resDue, resTarget) };

  // Every response (only while open)
  let every: Timer | null = null;
  if (open) {
    const everyTarget = parseTarget(tg.every);
    const start = req.last_team_response_at ?? req.first_response_at ?? req.created;
    const everyDue = addBusinessMinutes(start, everyTarget);
    every = { due: everyDue, state: paused ? "paused" : runningState(now, everyDue, everyTarget) };
  }
  return { first, every, resolution };
}
