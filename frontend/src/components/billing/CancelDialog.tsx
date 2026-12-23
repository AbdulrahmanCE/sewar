import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Button, Textarea, Input, Checkbox, Label } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";
import * as api from "@/services/api";

/** Cancel subscription (R3 §3.7) — three steps: reason → what happens → type CANCEL. */
export function CancelDialog({ open, onOpenChange, onCancelled }: { open: boolean; onOpenChange: (v: boolean) => void; onCancelled: () => void }) {
  const { t } = useApp();
  const [step, setStep] = useState(1);
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const REASONS = [
    { key: "expensive", label: t("cancel_r_expensive") }, { key: "missing", label: t("cancel_r_missing") },
    { key: "moving", label: t("cancel_r_moving") }, { key: "not_using", label: t("cancel_r_not_using") }, { key: "other", label: t("cancel_r_other") },
  ];

  async function finish() { await api.cancel_subscription(reason, comment); onOpenChange(false); onCancelled(); }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{t("cancel_title")}</DialogTitle></DialogHeader>

        {step === 1 && (
          <div className="space-y-3">
            <div className="text-sm font-medium">{t("cancel_why")}</div>
            <div className="space-y-1.5">
              {REASONS.map((r) => (
                <label key={r.key} className={`flex items-center gap-2 rounded-lg border p-2.5 text-sm ${reason === r.key ? "border-primary bg-primary/5" : "border-border"}`}>
                  <input type="radio" checked={reason === r.key} onChange={() => setReason(r.key)} /> {r.label}
                </label>
              ))}
            </div>
            <Textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder={t("cancel_comment")} />
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{t("cancel_what_happens")}</p>
            <label className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-sm"><Checkbox checked={understood} onCheckedChange={(v) => setUnderstood(v === true)} className="mt-0.5" /> {t("cancel_understand")}</label>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-2">
            <Label>{t("cancel_type")}</Label>
            <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="CANCEL" />
          </div>
        )}

        <DialogFooter>
          <Button variant="secondary" onClick={() => (step === 1 ? onOpenChange(false) : setStep(step - 1))}>{step === 1 ? t("cancel") : t("back")}</Button>
          {step < 3 ? (
            <Button disabled={(step === 1 && !reason) || (step === 2 && !understood)} onClick={() => setStep(step + 1)}>{t("sch_next") ?? "Next"}</Button>
          ) : (
            <Button variant="secondary" className="text-destructive" disabled={confirmText !== "CANCEL"} onClick={finish}>{t("cancel_title")}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
