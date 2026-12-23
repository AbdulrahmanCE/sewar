import { Pill } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";
import { getState } from "@/lib/store";
import { stage } from "@/lib/format";
import type { LifecycleKey, Tint } from "@/data/types";

const TINT: Record<Tint, string> = {
  teal: "bg-success/15 text-success",
  sky: "bg-info/15 text-info",
  red: "bg-destructive/15 text-destructive",
  amber: "bg-warning/15 text-warning",
  orange: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  violet: "bg-primary/15 text-primary",
  muted: "bg-muted text-muted-foreground",
};

/** Renders a lifecycle stage KEY as a tinted pill, with its label + colour read from config (brief §3). */
export function StatusChip({ lifecycle, value }: { lifecycle: LifecycleKey; value: string }) {
  const { language } = useApp();
  const s = stage(getState().config, lifecycle, value);
  return <Pill className={TINT[s.tint]}>{language === "ar" ? s.label.ar : s.label.en}</Pill>;
}
