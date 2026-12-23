/**
 * AI Agents (R6) helpers. Avatars: the illustrated files ship at src/assets/agents/<key>.png; when one is missing
 * we fall back to a DiceBear "notionists" avatar seeded by the agent key (§1). No agent assets are bundled yet, so
 * every agent currently uses the fallback (named in the build report). Note: the fallback is fetched over the network.
 */
const ASSETS = import.meta.glob("@/assets/agents/*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

/** Agent id → its avatar filename stem (R6 §3 — each record's `avatar` key). */
export const AGENT_AVATAR: Record<string, string> = {
  // The 11 catalogue agents — illustrated robot figures (O11 §12). The 2 custom agents keep their own avatars.
  "agent-sales": "agent-sales",
  "agent-customer-service": "agent-customer-service",
  "agent-partner": "agent-partner-relations",
  "agent-field": "agent-field-team",
  "agent-operations": "agent-operations",
  "agent-matching": "agent-matching",
  "agent-graphic": "agent-graphic-designer",
  "agent-social": "agent-social-media-officer",
  "agent-market": "agent-market-analyst",
  "agent-performance": "agent-performance-analyst",
  "agent-governance": "agent-governance-advisor",
  "agent-group-quote": "group-quote-assistant",
  "visa-document-checker": "knowledge-writer",
};

/** Resolve an agent id OR an avatar stem to its illustrated PNG. Returns undefined when no file exists. */
export function agentAvatar(key: string): string | undefined {
  const stem = AGENT_AVATAR[key] ?? key;
  const hit = Object.entries(ASSETS).find(([p]) => p.endsWith(`/${stem}.png`));
  return hit?.[1];
}

/** Credits left for one agent (R6 §2): its own allowance first, then its own overtime. Never pooled across agents. */
export const creditsLeft = (used: number, allowance: number, overtime = 0) => allowance - used + overtime;
export const usagePct = (used: number, allowance: number) => (allowance > 0 ? Math.min(100, (used / allowance) * 100) : 0);
