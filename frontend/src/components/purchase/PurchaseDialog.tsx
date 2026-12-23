import { useEffect, useState } from "react";
import { Dialog, DialogContent, Button } from "@solvfast/ui";
import { ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { FLOW, type FlowType } from "@/components/purchase/flow";
import { Stepper } from "@/components/purchase/Stepper";

export interface StepDef {
  key: string;
  label: string;
  body: React.ReactNode;
  canNext?: boolean;        // gate the Next/primary button (default true)
  primaryLabel?: string;    // custom primary label on this step (e.g. "Pay SAR 375.00", "Confirm upgrade")
  onPrimary?: () => Promise<void> | void; // run (with a processing spinner) before advancing
  terminal?: boolean;       // the Done step — primary becomes "Close"
}

/**
 * One purchase/plan-change popup for the whole product (S1 §1). Header icon + title + numbered stepper, a body per
 * step, and a footer (Cancel/Back · Next/primary). Coloured by flow: teal upgrade · red downgrade · brand purchase.
 */
export function PurchaseDialog({ open, onOpenChange, flow, title, steps, titleIcon }: {
  open: boolean; onOpenChange: (v: boolean) => void; flow: FlowType; title: string; steps: StepDef[]; titleIcon?: React.ReactNode;
}) {
  const { t } = useApp();
  const [idx, setIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  // Always start at step 0 when (re)opened, so no caller can leak a stale step. (S1 §1 — one popup, reset each time.)
  useEffect(() => { if (open) { setIdx(0); setBusy(false); } }, [open]);
  const f = FLOW[flow];
  const Icon = f.icon;
  const cur = steps[Math.min(idx, steps.length - 1)];
  const nodes = steps.filter((s) => !s.terminal);
  const curNodeIdx = cur.terminal ? nodes.length : nodes.indexOf(cur);

  async function primary() {
    if (busy) return; // guard against double-clicks firing the mutation twice
    if (cur.terminal) { onOpenChange(false); return; }
    if (cur.onPrimary) {
      setBusy(true);
      try { await cur.onPrimary(); } finally { setBusy(false); }
    }
    setIdx((i) => Math.min(i + 1, steps.length - 1));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg gap-0 p-0">
        {/* Header (the design system's DialogContent provides the top-right close ×) */}
        <div className="flex items-center gap-3 p-5 pb-3 pe-10">
          {titleIcon ? (
            <span className="grid h-9 w-9 shrink-0 place-items-center">{titleIcon}</span>
          ) : (
            <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full" style={{ background: f.soft }}>
              <Icon className="h-5 w-5" style={{ color: f.color }} />
            </span>
          )}
          <h2 className="flex-1 text-lg font-bold">{title}</h2>
        </div>

        {/* Stepper */}
        <div className="px-5 pb-3"><Stepper steps={nodes} current={curNodeIdx} color={f.color} /></div>
        <div className="border-t border-border" />

        {/* Body */}
        <div className="max-h-[60vh] overflow-y-auto p-5">{cur.body}</div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-border p-5 pt-4">
          {cur.terminal ? <span /> : (
            <Button variant={idx === 0 ? "text" : "secondary"} onClick={() => (idx === 0 ? onOpenChange(false) : setIdx((i) => i - 1))}>
              {idx === 0 ? t("cancel") : <><ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t("back")}</>}
            </Button>
          )}
          <Button
            onClick={primary}
            disabled={busy || cur.canNext === false}
            style={cur.terminal ? undefined : { background: f.color, color: "#fff" }}
            className="min-w-28"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" />
              : cur.terminal ? t("close")
              : cur.primaryLabel ? cur.primaryLabel
              : <>{t("site_next")} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></>}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
