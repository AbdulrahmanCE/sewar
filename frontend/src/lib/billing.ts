/**
 * Billing model (R3 §1.5 / §4.4) — the catalogue prices, tiers and the derived monthly/one-time figures.
 * Stored here as data so no screen types a price. SAR = USD × 3.75; monthly = × 1.2 (pay 10/12 annual).
 */
export const SAR = 3.75;
export const MONTHLY = 1.2;
/** Implementation hour rate = USD 40 × SAR (R3 §1.5 / R4 §3.4). */
export const IMPL_RATE_SAR = Math.round(40 * SAR * 100) / 100; // 150
/** Implementation hours included at each tier (S1 §2.6). */
export const TIER_HOURS = [72, 116, 159, 216, 288, 360];
export const tierHours = (tier: number) => TIER_HOURS[tier - 1];

/** Proration for a mid-cycle change (R3 §1.6 / R6 §6.2): the days left in this cycle. The record's cycle is
 * 2026-11-02 → 2026-12-01; the spec treats it as 28 of 30 days left (468.75 × 28/30 = 437.50). */
export const CYCLE_DAYS = 30;
export const DAYS_LEFT = 28;
export const prorate = (amount: number) => Math.round(amount * (DAYS_LEFT / CYCLE_DAYS) * 100) / 100;
export const prorateCredits = (credits: number) => Math.round(credits * (DAYS_LEFT / CYCLE_DAYS));

/** AI-agents cycle proration (R6 §2.6): 2026-10-15 → 2026-11-14 (31 days); 12 left on 2026-11-03. */
export const AGENT_CYCLE_DAYS = 31;
export const AGENT_DAYS_LEFT = 12;
export const prorateAgent = (amount: number) => Math.round(amount * (AGENT_DAYS_LEFT / AGENT_CYCLE_DAYS) * 100) / 100;
export const prorateAgentCredits = (credits: number) => Math.round(credits * (AGENT_DAYS_LEFT / AGENT_CYCLE_DAYS));

export interface Tier { n: number; min: number; max: number; factor: number; hoursFactor: number }
export const TIERS: Tier[] = [
  { n: 1, min: 1, max: 10, factor: 1.0, hoursFactor: 1.0 },
  { n: 2, min: 11, max: 20, factor: 1.5, hoursFactor: 1.6 },
  { n: 3, min: 21, max: 40, factor: 2.2, hoursFactor: 2.2 },
  { n: 4, min: 41, max: 75, factor: 3.2, hoursFactor: 3.2 },
  { n: 5, min: 76, max: 150, factor: 4.8, hoursFactor: 4.8 },
  { n: 6, min: 151, max: 300, factor: 7.0, hoursFactor: 7.0 },
];
/** The tier the client is on + their active users come from the subscription record, never a constant. */
export const tierFactor = (tier: number): number => TIERS[tier - 1].factor;

/** A catalogue tier-1 monthly price (as stored in marketplace.monthly_price) shown at the client's tier. */
export function priceAtTier(tier1Price: number, tier: number): number {
  return Math.round(tier1Price * tierFactor(tier) * 100) / 100;
}

/** ServeFast uses the document's own per-tier USD table (not the generic factor). */
const SERVEFAST_USD = [145, 218, 319, 464, 696, 1015];

/** Monthly SAR for the client's current subscribed packages+apps at a given tier. */
export function packagesAppsMonthly(tier: number): number {
  const f = TIERS[tier - 1].factor;
  const servefast = SERVEFAST_USD[tier - 1] * SAR * MONTHLY;
  const sada = 120 * f * SAR * MONTHLY;
  const quotation = 15 * f * SAR * MONTHLY;
  return Math.round((servefast + sada + quotation) * 100) / 100;
}

/** A catalogue item's monthly SAR at the client's tier (generic factor; add-ons too). */
export function itemMonthly(usd: number, tier: number): number {
  return Math.round(usd * TIERS[tier - 1].factor * SAR * MONTHLY * 100) / 100;
}

/** One-time implementation for a new item: hours × tier hours-factor (rounded up); fee = hours × USD 40 × SAR. */
export const ITEM_HOURS: Record<string, number> = {
  "mk-quotation": 4, "mk-contracts": 8, "mk-hr": 8, "mk-payroll": 8, "mk-inventory": 8, "mk-accounting": 12,
  "mk-saqr": 48, "mk-sada": 36, "mk-complai": 40, "mk-rihla": 40, "mk-sabq": 40,
  // Industry packages (ServeFast ≈ 72 base → 116 h at tier 2); larger suites scale up with their app count.
  "mk-servefast": 72, "mk-hotelswave-basic": 96, "mk-hotelswave-adv": 164, "mk-orderfast": 132, "mk-shipfast": 150,
};
export function itemImplementation(itemId: string, tier: number): { hours: number; fee: number } {
  const base = ITEM_HOURS[itemId] ?? 8;
  const hours = Math.ceil(base * TIERS[tier - 1].hoursFactor);
  return { hours, fee: Math.round(hours * 40 * SAR * 100) / 100 };
}
