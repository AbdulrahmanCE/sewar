import { Check } from "lucide-react";

/**
 * The one stepper used across the product (S1 §1.1) — numbered 32px circles with the label beside each, joined by
 * a line, filled in the flow's colour for done/current. `color` defaults to the brand accent (primary).
 */
export function Stepper({ steps, current, color = "hsl(var(--primary))", onStepClick, labelClassName = "", reached }: {
  steps: { key: string; label: string }[]; current: number; color?: string; onStepClick?: (index: number) => void; labelClassName?: string; reached?: number;
}) {
  return (
    <div className="flex items-center">
      {steps.map((s, i) => {
        const done = i < current, active = i === current;
        // done → GREEN filled circle + check · current → the flow-colour ring with the number · upcoming → muted
        const green = "hsl(var(--success))";
        const circleCls = done ? "" : active ? "border-2" : "border-2 border-muted bg-muted text-muted-foreground";
        const circleStyle = done ? { background: green, color: "#fff" } : active ? { borderColor: color, color } : undefined;
        // Any step the user has already reached is clickable (jump forward or back), not just completed ones.
        const clickable = !!onStepClick && i !== current && (reached != null ? i <= reached : done);
        return (
          <div key={s.key} className="flex flex-1 items-center last:flex-none">
            <button type="button" disabled={!clickable} onClick={() => clickable && onStepClick!(i)} className={`flex items-center gap-2 ${clickable ? "cursor-pointer" : "cursor-default"}`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${circleCls}`} style={circleStyle}>
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span className={`whitespace-nowrap text-sm ${active ? "font-semibold text-foreground" : "text-muted-foreground"} ${labelClassName}`}>{s.label}</span>
            </button>
            {i < steps.length - 1 && <span className="mx-2 h-px flex-1" style={{ background: done ? green : "hsl(var(--border))" }} />}
          </div>
        );
      })}
    </div>
  );
}
