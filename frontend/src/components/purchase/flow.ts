import { ArrowUpCircle, ArrowDownCircle, Wallet, Repeat, type LucideIcon } from "lucide-react";

/**
 * The three flow types (S1 §1.1) and their colour. Teal `#11BF9D` for upgrades, red (danger) for downgrades.
 * The spec's "--accent" is a near-white token in this design system, so purchases use the brand **primary**
 * (Violet in light / Flame in dark) — the visible brand accent — instead.
 */
export type FlowType = "upgrade" | "downgrade" | "purchase" | "request";
export interface FlowStyle { color: string; soft: string; icon: LucideIcon }

export const FLOW: Record<FlowType, FlowStyle> = {
  upgrade: { color: "#11BF9D", soft: "rgba(17,191,157,0.15)", icon: ArrowUpCircle },
  downgrade: { color: "hsl(var(--destructive))", soft: "hsl(var(--destructive) / 0.15)", icon: ArrowDownCircle },
  purchase: { color: "hsl(var(--primary))", soft: "hsl(var(--primary) / 0.15)", icon: Wallet },
  // A request that charges nothing now (e.g. Switch industry package, U3 §5.5) — neutral brand accent, no wallet.
  request: { color: "hsl(var(--primary))", soft: "hsl(var(--primary) / 0.15)", icon: Repeat },
};
