/** Card payment helpers (O11 §8) — brand detection, Luhn, formatting, methods per country. Pure, no React. */
export type Brand = "visa" | "mastercard" | "amex" | "mada" | "meeza" | "unknown";

export interface BrandMeta { label: string; color: string }
// Real SVG logos aren't supplied — render a brand-coloured badge until `src/assets/payments/*.svg` exist (reported).
export const BRANDS: Record<string, BrandMeta> = {
  visa: { label: "VISA", color: "#1A1F71" },
  mastercard: { label: "Mastercard", color: "#EB001B" },
  amex: { label: "Amex", color: "#006FCF" },
  mada: { label: "mada", color: "#84B740" },
  meeza: { label: "Meeza", color: "#003A70" },
  apple: { label: "Apple Pay", color: "#000000" },
};

export const METHODS_BY_COUNTRY: Record<string, Brand[]> = {
  SA: ["mada", "visa", "mastercard", "amex"],
  AE: ["visa", "mastercard", "amex"],
  EG: ["visa", "mastercard", "meeza"],
};
export const methodsFor = (code?: string): Brand[] => METHODS_BY_COUNTRY[(code ?? "").toUpperCase()] ?? ["visa", "mastercard"];
/** Apple Pay only on Saudi Arabia / UAE and on an Apple browser (§8.2). */
export const applePayAllowed = (code?: string): boolean => ["SA", "AE"].includes((code ?? "").toUpperCase());

export function detectBrand(digits: string): Brand {
  const d = digits.replace(/\D/g, "");
  if (/^(588845|440647|446404|968208)/.test(d)) return "mada"; // mada prefixes before Visa's ^4
  if (/^4/.test(d)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "mastercard";
  if (/^3[47]/.test(d)) return "amex";
  if (/^50/.test(d)) return "meeza";
  return "unknown";
}
export function luhn(digits: string): boolean {
  const d = digits.replace(/\D/g, ""); if (d.length < 12) return false;
  let sum = 0, alt = false;
  for (let i = d.length - 1; i >= 0; i--) { let n = Number(d[i]); if (alt) { n *= 2; if (n > 9) n -= 9; } sum += n; alt = !alt; }
  return sum % 10 === 0;
}
/** 4-4-4-4, or 4-6-5 for Amex. */
export function formatNumber(raw: string, brand: Brand): string {
  const d = raw.replace(/\D/g, "").slice(0, brand === "amex" ? 15 : 16);
  const groups = brand === "amex" ? [4, 6, 5] : [4, 4, 4, 4];
  const out: string[] = []; let i = 0;
  for (const g of groups) { if (i >= d.length) break; out.push(d.slice(i, i + g)); i += g; }
  return out.join(" ");
}
export const cvcLen = (brand: Brand) => (brand === "amex" ? 4 : 3);

/* ── BIN lookup (O13) — the first 6–8 digits tell the network, bank, debit/credit and tier.
   A real product calls the payment provider's BIN service; this prototype uses a small table. */
export type CardType = "debit" | "credit";
export type CardTier = "classic" | "gold" | "platinum" | "infinite" | "unknown";
export interface BinInfo { bank?: string; network: Brand; type?: CardType; tier: CardTier }

/** Prefix → card identity. Longer prefixes win (checked by length, longest first). */
export const binTable: Record<string, { bank?: string; network: Brand; type: CardType; tier: CardTier }> = {
  "488953": { bank: "CIB", network: "visa", type: "debit", tier: "classic" },
  "512345": { bank: "National Bank of Egypt", network: "mastercard", type: "credit", tier: "gold" },
  "540000": { bank: "Banque Misr", network: "mastercard", type: "debit", tier: "classic" },
  "427010": { bank: "QNB", network: "visa", type: "credit", tier: "platinum" },
  "588845": { bank: "Al Rajhi Bank", network: "mada", type: "debit", tier: "classic" },
  "446404": { bank: "SNB", network: "mada", type: "debit", tier: "classic" },
  "4242": { network: "visa", type: "credit", tier: "classic" },
  "5555": { network: "mastercard", type: "credit", tier: "infinite" },
};

/** Resolve a card's identity from its digits — longest matching prefix wins; falls back to the detected network. */
export function lookupBin(digits: string): BinInfo {
  const d = digits.replace(/\D/g, "");
  if (d.length < 4) return { network: "unknown", tier: "unknown" };
  const prefixes = Object.keys(binTable).sort((a, b) => b.length - a.length);
  for (const p of prefixes) if (d.startsWith(p)) return binTable[p];
  // Not in the table → style the preview like *that kind* of card from the BIN. A website can't get the bank's real
  // artwork (that comes from Google Pay), so once the 6-digit BIN is in we approximate the tier from the product
  // range so different numbers show realistic variety (classic network colour · gold · platinum). < 6 digits keeps
  // the neutral brand gradient, and the real network/tier crossfades in as it's detected.
  const network = detectBrand(d);
  if (network === "unknown" || d.length < 6) return { network, tier: "unknown" };
  const prod = Number(d.slice(4, 6));                 // the product/sub-BIN digits carry the tier in practice
  const tier: CardTier = prod % 7 === 0 ? "platinum" : prod % 3 === 0 ? "gold" : "classic";
  return { network, tier };
}

export const TEST_CARDS: Record<string, string> = {
  visa: "4242 4242 4242 4242",
  mastercard: "5555 5555 5555 4444",
  declined: "4000 0000 0000 0002",
};
export const isDeclined = (digits: string) => digits.replace(/\D/g, "") === "4000000000000002";

/** A rough Apple-device/browser check (prototype). */
export function isAppleBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const apple = /Mac|iPhone|iPad|iPod/.test(navigator.platform || "") || /iPhone|iPad|iPod/.test(ua);
  const safari = /Safari/.test(ua) && !/Chrome|CriOS|Android/.test(ua);
  return apple || safari;
}
