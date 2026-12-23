import { useApp } from "@/contexts/AppContext";
import { useConfig } from "@/hooks/useConfig";
import { loc } from "@/lib/format";
import { cn } from "@solvfast/ui";
import { Check } from "lucide-react";
import type { LifecycleKey } from "@/data/types";

/**
 * Horizontal stage line for a lifecycle, read from config.lifecycles[key]. Stages up to and including the
 * current one are "done"; the current stage is highlighted. Pass `only` to show just the main-path stages
 * (branch states like rejected / publish_failed are dropped unless they are the current stage).
 */
export function StageLine({
  lifecycle,
  current,
  only,
}: {
  lifecycle: LifecycleKey;
  current: string;
  only?: string[];
}) {
  const { language } = useApp();
  const cfg = useConfig();
  if (!cfg) return null;
  let stages = cfg.lifecycles[lifecycle] ?? [];
  if (only) stages = stages.filter((s) => only.includes(s.key) || s.key === current);
  const currentIdx = stages.findIndex((s) => s.key === current);

  return (
    <ol className="flex flex-wrap items-center gap-y-3">
      {stages.map((s, i) => {
        const done = currentIdx >= 0 && i < currentIdx;
        const active = i === currentIdx;
        return (
          <li key={s.key} className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                done && "border-success bg-success/15 text-success",
                active && "border-primary bg-primary/15 text-primary",
                !done && !active && "border-border text-muted-foreground",
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={cn("text-sm", active ? "font-medium text-foreground" : "text-muted-foreground")}>
              {loc(s.label, language)}
            </span>
            {i < stages.length - 1 && <span className="mx-1 h-px w-5 bg-border" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}
