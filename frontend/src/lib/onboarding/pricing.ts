/**
 * O4 one-time pricing (master doc §14.2) — everything priced in coins, 1 coin = USD 0.10.
 * Subscription (packages/agents) still uses billing.ts; this module adds setup credit, connections and data move.
 */
import { SAR } from "@/lib/billing";
export const COIN_USD = 0.10;
export const COIN_SAR = Math.round(COIN_USD * SAR * 1000) / 1000; // 0.375
export const coinsToSar = (coins: number) => Math.round(coins * COIN_SAR * 100) / 100;
export const TEAM_HOUR_SAR = 142.5;

/* Team hours (I10) — hands-on help from our team, bought in 5/10-hour packages during implementation.
 * The hourly implementation rate comes from SaaS Pricing Management (never hardcoded on a screen): USD 40/hour.
 * 5 h = USD 200 = SAR 750.00 · 10 h = USD 400 = SAR 1,500.00 (before VAT). Read via teamHoursPrice(). */
export const TEAM_HOURLY_USD = 40;
export const teamHoursPrice = (hours: number): number => Math.round(hours * TEAM_HOURLY_USD * SAR * 100) / 100;

/* ═══════════════════════ SaaS Pricing Management (I7) ═══════════════════════
 * The admin rate card for one-time connections (Integrations Rate) and data moves (Data Migration Rate).
 * In the live product this is read from the SaaS Pricing Management doctype; here it is the mock config.
 * A screen NEVER types a price — it reads connectionPrice()/dataPrice() which read this object.
 *
 * price = agent_hours × coins_per_agent_hour × coin_value + human_hours × hourly_price   (all from here).
 * The per-level `price_sar` below is that computed figure (what SaaS Pricing Management publishes); the
 * agent-hour component is fractional and never shown, so we store the published figure and the human_hours
 * that drive the "Includes N hours of our team" line. §0's table is the check — see the assert at the end.
 */
export type ConnLevel = "simple" | "medium" | "advanced" | "complex" | "very_complex";
export type DataLevel = "simple" | "medium" | "complex";
export type Level = ConnLevel;
export interface RateRow { human_hours: number; price_sar: number }

export const PRICING = {
  coins_per_agent_hour: 8,
  coin_value_usd: COIN_USD,     // USD 0.10
  hourly_price_usd: 25,         // one team hour, USD
  sar: SAR,                     // USD → SAR 3.75
  /** Integrations Rate — one-time connection setup. very_complex maps onto complex. */
  integrations: {
    simple:       { human_hours: 0, price_sar: 104 },
    medium:       { human_hours: 0, price_sar: 112 },
    advanced:     { human_hours: 0, price_sar: 124 },
    complex:      { human_hours: 8, price_sar: 850 },
    very_complex: { human_hours: 8, price_sar: 850 },
  } as Record<ConnLevel, RateRow>,
  /** Data Migration Rate — one-time import. */
  data_migration: {
    simple:  { human_hours: 0, price_sar: 124 },
    medium:  { human_hours: 0, price_sar: 148 },
    complex: { human_hours: 0, price_sar: 196 },
  } as Record<DataLevel, RateRow>,
};

// ── Connections (Integrations Rate) ───────────────────────────────────────
export const connectionPrice = (level: ConnLevel): number => PRICING.integrations[level].price_sar;
/** Team hours included in a connection's setup (drives the "Includes N hours of our team" line). */
export const connectionTeamHours = (level: ConnLevel): number => PRICING.integrations[level].human_hours;

// ── Data move (Data Migration Rate) ───────────────────────────────────────
export const dataPrice = (level: DataLevel): number => PRICING.data_migration[level].price_sar;
/** The move's level from an onboarding source (rows/kind). */
export function dataLevel(src: { type: string; rows?: number; access?: string }): DataLevel {
  if (src.type === "paper") return "complex";
  if (src.type === "system") return src.access === "api" ? "complex" : "medium";
  const rows = src.rows ?? 0; // spreadsheets
  if (rows > 50000) return "complex";
  if (rows > 5000) return "medium";
  return "simple";
}
/** The import's level from the checked files (I7 §3.3): one clean file ≤5k → simple; several / ≤50k / more
 * problems → medium; >50k or linked history → complex. `problemPct` is skipped-rows ÷ total. */
export function importLevel(opts: { files: number; rows: number; problemPct: number; linked?: boolean }): DataLevel {
  if (opts.rows > 50000 || opts.linked) return "complex";
  if (opts.files > 1 || opts.rows > 5000 || opts.problemPct >= 0.02) return "medium";
  return "simple";
}

// §0 check — the published prices must equal the spec table (dev assert, stripped in prod builds).
if (import.meta.env?.DEV) {
  const want: [string, number][] = [
    [connectionPrice("simple"), 104], [connectionPrice("medium"), 112], [connectionPrice("advanced"), 124], [connectionPrice("complex"), 850],
    [dataPrice("simple"), 124], [dataPrice("medium"), 148], [dataPrice("complex"), 196],
  ].map(([a, b]) => [`${a}`, b]);
  for (const [got, exp] of want) if (Number(got) !== exp) console.error(`[pricing] I7 §0 mismatch: got ${got}, expected ${exp}`);
}

// ── Setup credit (Sewar's agents) ────────────────────────────────────────
export const SETUP_COIN_RATE = 105; // coins per computed hour
export const APP_SIZE_HOURS = { S: 4, M: 8, L: 12, XL: 16 } as const;
// Size factor by office users (§7.2 bands).
const FACTOR_BANDS: [number, number][] = [[10, 1.0], [25, 1.3], [50, 1.6], [100, 1.9], [150, 2.2], [200, 2.5], [250, 2.8], [10000, 3.1]];
export const sizeFactor = (users: number) => (FACTOR_BANDS.find(([max]) => users <= max)?.[1] ?? 3.1);
// Hours per app (by catalogue app id or marketplace id); default Medium.
export const APP_HOURS: Record<string, number> = {
  "ca-crm": 12, "ca-omni": 16, "ca-ticket": 8, "ca-service": 12,
  "mk-quotation": 4, "mk-contracts": 8, "mk-hr": 8, "mk-payroll": 8, "mk-inventory": 8, "mk-accounting": 12,
};
/** Setup credit in coins: (12 base + Σ app hours of the chosen apps/add-ons) × size factor × 105. */
export function setupCreditCoins(appHours: number[], users: number): number {
  const base = 12 + appHours.reduce((s, h) => s + h, 0);
  return Math.round(base * sizeFactor(users) * SETUP_COIN_RATE);
}

// ── Optional team hours ──────────────────────────────────────────────────
export type TeamOption = "none" | "starter" | "consultation";
export const TEAM_HOURS: Record<Exclude<TeamOption, "none">, number> = { starter: 84, consultation: 252 };
export function teamPrice(opt: TeamOption): number {
  if (opt === "none") return 0;
  const h = TEAM_HOURS[opt];
  const disc = h >= 200 ? 0.15 : h >= 100 ? 0.10 : h >= 50 ? 0.05 : 0;
  return Math.round(h * TEAM_HOUR_SAR * (1 - disc) * 100) / 100;
}

// ── Agent workload default from customers/month ──────────────────────────
export function workloadFromCustomers(customers?: string): string {
  // `customers` is a number (customers/month); also tolerate the old chip-key form.
  if (customers === "o5000") return "full_time";
  if (customers === "2000_5000") return "part_time";
  const n = Number(customers ?? 0);
  if (n > 5000) return "full_time";
  if (n > 2000) return "part_time";
  return "on_call"; // up to 2,000 (and unknown)
}
export const WORKLOAD_LABEL: Record<string, { label: { ar: string; en: string }; plan: string }> = {
  on_call: { label: { ar: "خفيف — بضع مهام أسبوعيًا", en: "Light — a few tasks a week" }, plan: "On-Call" },
  part_time: { label: { ar: "منتظم — عمل يومي بجانب فريقك", en: "Regular — daily work beside your team" }, plan: "Part-Time" },
  full_time: { label: { ar: "كامل — يتولّى معظم هذا العمل", en: "Full — handles most of this work" }, plan: "Full-Time" },
};
