import { Button } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";

/**
 * Inline confirmation bar (brief §3: confirmations are inline bars, never dialogs). A light-accent strip
 * holding a message and Confirm / Cancel. Direction-aware; used across the Coins, Plan and Execution pages.
 */
export function ConfirmBar({
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  tone = "accent",
}: {
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  tone?: "accent" | "destructive";
}) {
  const { t } = useApp();
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm ${
        tone === "destructive" ? "border-destructive/30 bg-destructive/5" : "border-primary/30 bg-primary/5"
      }`}
    >
      <span>{message}</span>
      <div className="flex shrink-0 gap-2">
        <Button size="sm" variant={tone === "destructive" ? "destructive" : "default"} onClick={onConfirm}>
          {confirmLabel ?? t("confirm")}
        </Button>
        <Button size="sm" variant="secondary" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </div>
  );
}
