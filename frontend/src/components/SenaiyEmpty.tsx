import { useApp } from "@/contexts/AppContext";
import { SENAIY } from "@/lib/senaiy";

/** Senaiy pointing at an empty-state's button (A1 §6.3) — 160px, flipped in Arabic so he faces the content. */
export function SenaiyEmpty({ className = "" }: { className?: string }) {
  const { language } = useApp();
  return <img src={SENAIY.pointing} alt="" className={`h-[160px] w-auto object-contain ${className}`} style={language === "ar" ? { transform: "scaleX(-1)" } : undefined} />;
}
