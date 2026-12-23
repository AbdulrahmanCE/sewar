/** Card-face visuals (O13) — tier-driven face style, a metallic chip, the contactless mark, and network logos.
 * A website can never receive the bank's real card artwork (those designs come from Google Pay), so we style the
 * preview to look like *that kind* of card from the BIN: network, bank, debit/credit and tier. */
import type { Brand, CardTier } from "@/lib/onboarding/payments";

export interface FaceStyle { gradient: string; dark: boolean; texture?: "brushed" | "carbon" }

const NETWORK_GRADIENT: Record<string, string> = {
  visa: "linear-gradient(135deg,#1A1F71,#2B3A9E)",
  mastercard: "linear-gradient(135deg,#1C1C1C,#3A3A3A)",
  mada: "linear-gradient(135deg,#00733C,#0A8F6A)",
  meeza: "linear-gradient(135deg,#0B2447,#13315C)",
  amex: "linear-gradient(135deg,#1A6CA8,#2B8FC9)",
};

/** The face look from the BIN tier + network. Unknown tier → the brand gradient (as originally built). */
export function faceStyle(tier: CardTier, network: Brand): FaceStyle {
  switch (tier) {
    case "gold": return { gradient: "linear-gradient(135deg,#B8860B,#E6C46A)", dark: true, texture: "brushed" };
    case "platinum": return { gradient: "linear-gradient(135deg,#8E9AA6,#D9DEE3)", dark: true };
    case "infinite": return { gradient: "linear-gradient(135deg,#0B0B0B,#2A2A2A)", dark: false, texture: "carbon" };
    case "classic": return { gradient: NETWORK_GRADIENT[network] ?? NETWORK_GRADIENT.visa, dark: false };
    default: return { gradient: "linear-gradient(135deg,#512195,#FE4E18)", dark: false };
  }
}

/** A realistic metal chip (gold on light faces, silver on dark) with contact lines. */
export function Chip({ dark }: { dark: boolean }) {
  const a = dark ? "#C9A227" : "#9CA3AF", b = dark ? "#F4D982" : "#E5E7EB", line = dark ? "#8A6D1B" : "#6B7280";
  return (
    <svg width="40" height="30" viewBox="0 0 40 30" aria-hidden className="drop-shadow-sm">
      <defs>
        <linearGradient id="chipg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={b} /><stop offset="0.5" stopColor={a} /><stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="39" height="29" rx="5" fill="url(#chipg)" stroke={line} strokeWidth="0.75" />
      <path d="M14 0 V30 M26 0 V30 M0 10 H40 M0 20 H40 M14 10 H26 M14 20 H26" stroke={line} strokeWidth="0.75" fill="none" opacity="0.7" />
      <rect x="14" y="10" width="12" height="10" rx="1.5" fill="none" stroke={line} strokeWidth="0.75" opacity="0.9" />
    </svg>
  );
}

/** Contactless payment waves. */
export function Contactless({ dark }: { dark: boolean }) {
  const c = dark ? "#1C1C1C" : "#ffffff";
  return (
    <svg width="22" height="26" viewBox="0 0 22 26" aria-hidden opacity="0.85">
      {[6, 10, 14].map((r, i) => (
        <path key={i} d={`M4 ${13 - r} A ${r} ${r} 0 0 1 4 ${13 + r}`} fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" opacity={0.9 - i * 0.15} />
      ))}
    </svg>
  );
}

/** The network's official-style logo, bottom-end of the face. */
export function NetworkLogo({ network, dark }: { network: Brand; dark: boolean }) {
  if (network === "mastercard")
    return (
      <svg width="48" height="30" viewBox="0 0 48 30" aria-label="Mastercard">
        <circle cx="19" cy="15" r="11" fill="#EB001B" />
        <circle cx="29" cy="15" r="11" fill="#F79E1B" />
        <path d="M24 6.5a11 11 0 0 0 0 17 11 11 0 0 0 0-17Z" fill="#FF5F00" />
      </svg>
    );
  if (network === "mada")
    return (
      <svg width="56" height="26" viewBox="0 0 56 26" aria-label="mada">
        <text x="2" y="19" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="18" fill={dark ? "#1C1C1C" : "#ffffff"}>mada</text>
        <rect x="30" y="20" width="18" height="3" rx="1.5" fill="#84B740" />
      </svg>
    );
  if (network === "amex")
    return <span className="rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-black tracking-tight text-[#006FCF]">AMEX</span>;
  if (network === "meeza")
    return <span className={`text-lg font-black italic tracking-tight ${dark ? "text-[#1C1C1C]" : "text-white"}`}>meeza</span>;
  if (network === "visa")
    return <span className={`text-xl font-black italic tracking-tight ${dark ? "text-[#1A1F71]" : "text-white"}`} style={{ fontFamily: "Georgia, serif" }}>VISA</span>;
  return null;
}
