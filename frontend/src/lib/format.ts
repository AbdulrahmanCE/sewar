import type { Loc, Lang, SewarConfig, LifecycleKey, Tint } from "@/data/types";

/** Pick the current-language string from a {ar,en} pair. */
export const loc = (l: Loc | undefined, lang: Lang): string => (l ? (lang === "ar" ? l.ar : l.en) : "");

/** Money: "SAR 3,925" / "٣٬٩٢٥ ر.س" — no decimals unless fractional. */
export function fmtSar(n: number, lang: Lang): string {
  const num = new Intl.NumberFormat(lang === "ar" ? "ar-SA" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  return lang === "ar" ? `${num} ر.س` : `SAR ${num}`;
}
export const fmtNum = (n: number, lang: Lang): string => new Intl.NumberFormat(lang === "ar" ? "ar-SA" : "en-US").format(n);

/** Resolve a lifecycle stage key → its {ar,en} label + tint from config (so "nothing is hardcoded"). */
export function stage(cfg: SewarConfig, lifecycle: LifecycleKey, key: string): { label: Loc; tint: Tint } {
  const def = cfg.lifecycles[lifecycle]?.find((s) => s.key === key);
  return def ? { label: def.label, tint: def.tint } : { label: { ar: key, en: key }, tint: "muted" };
}
