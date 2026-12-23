/**
 * Derived figures — the "one record, one number" guarantee (brief §3). NOTHING here is stored; every shared
 * total is computed from the store so pages always agree. Also the timestamp-based progress (no timers, so a
 * mid-build reload resumes correctly) and the pure risk classification.
 */
import type { StoreState, PayLine, SewarConfig } from "@/data/types";

export const planRatio = (cfg: SewarConfig, key: string): number =>
  (cfg.plan_ratios as Record<string, number>)[key] ?? 1;

export const agentPlanPrice = (a: { ft_price: number }, cfg: SewarConfig, key: string) => a.ft_price * planRatio(cfg, key);
export const agentAllowance = (a: { ft_allowance: number }, cfg: SewarConfig, key: string) => Math.round(a.ft_allowance * planRatio(cfg, key));

/** The "Every month" lines. Apps lines are explicit (one per subscribed package/app, R1 §5); the sewar + agents
 * lines are derived so hiring/package changes keep the total correct. */
export function computePayLines(s: StoreState): PayLine[] {
  const sewarPkg = s.config.coin_packages.find((p) => p.key === s.wallet.package_key);
  // Every hired agent (including one that is "leaving") pays until its renewal date.
  const agentsTotal = s.agents
    .filter((a) => a.is_hired)
    .reduce((n, a) => n + agentPlanPrice(a, s.config, a.hired_plan_key || "full_time"), 0);
  const lines = s.subscription.pay_lines.map((l) => {
    if (l.kind === "sewar") return { ...l, amount: sewarPkg ? sewarPkg.price : l.amount };
    if (l.kind === "agents") return { ...l, amount: agentsTotal };
    return l; // apps lines are stored explicitly
  });
  // Senaiy Copilot (U4 §5) — one aggregate line once any seats are bought.
  const copilotTotal = (s.copilots ?? []).reduce((n, c) => n + c.bought.standard * (c.levels.find((l) => l.key === "standard")?.price ?? 0) + c.bought.premium * (c.levels.find((l) => l.key === "premium")?.price ?? 0), 0);
  if (copilotTotal > 0) {
    const seats = (s.copilots ?? []).reduce((n, c) => n + c.bought.standard + c.bought.premium, 0);
    lines.push({ key: "copilot", kind: "copilot", what: { ar: "سِنائي كوبايلوت", en: "Senaiy Copilot" }, explanation: { ar: `${seats} مقعدًا`, en: `${seats} seats` }, amount: Math.round(copilotTotal * 100) / 100, status: "active" });
  }
  return lines;
}
export const monthlyTotal = (s: StoreState): number => computePayLines(s).reduce((n, l) => n + l.amount, 0);

// ----- coins -----
export const usedThisMonth = (s: StoreState): number => s.ledger.reduce((n, r) => n + r.coins, 0);
export const coinsAvailable = (s: StoreState): number => s.wallet.monthly_grant + s.wallet.topup_coins_added - usedThisMonth(s);

// ----- invoices -----
export const outstanding = (s: StoreState): number => s.invoices.filter((i) => i.status === "due").reduce((n, i) => n + i.amount, 0);
export const onetimeTotals = (s: StoreState) => {
  const total = s.subscription.onetime_fees.reduce((n, f) => n + f.total, 0);
  const paid = s.subscription.onetime_fees.reduce((n, f) => n + f.paid, 0);
  return { total, paid, remaining: total - paid };
};

// ----- build request estimate -----
export function estimateCoins(stories: { points: number; removed: boolean }[], _cfg: SewarConfig): { points: number; coins: number } {
  const active = stories.filter((st) => !st.removed);
  const points = active.reduce((n, st) => n + st.points, 0);
  const coins = active.reduce((n, st) => n + st.points * 50, 0); // 50 coins/point (in-app-agent removed, patch v1.2 §6.4)
  return { points, coins };
}
export const capFor = (coins: number, cfg: SewarConfig) => Math.round(coins * (1 + cfg.coins_config.cap_margin_pct));

// ----- timestamp-based progress (phases ~15s, deployment ~4s, backup ~3s) -----
/** Fraction 0..1 elapsed since an ISO/datetime start over `durationMs`. */
export function elapsedFraction(startedAt: string | undefined, durationMs: number): number {
  if (!startedAt) return 0;
  const start = new Date(startedAt.replace(" ", "T")).getTime();
  if (Number.isNaN(start)) return 0;
  return Math.max(0, Math.min(1, (Date.now() - start) / durationMs));
}

// ----- risk classification (pure, from config) -----
export type RiskLevel = "low" | "high" | "blocked";
export function classifyRisk(riskItems: string[], anyFailedCheck: boolean, cfg: SewarConfig): RiskLevel {
  if (anyFailedCheck) return "blocked";
  const highKeys = new Set(cfg.risk_rules.high.map((r) => r.key));
  if (riskItems.some((k) => highKeys.has(k))) return "high";
  return "low";
}
