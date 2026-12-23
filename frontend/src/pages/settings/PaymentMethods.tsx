import { useState } from "react";
import { Card, CardContent, Button, Pill, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@solvfast/ui";
import { CreditCard, Plus, MoreVertical, X, Check } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { useCardForm } from "@/components/purchase/CardForm";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import * as api from "@/services/api";
import type { SavedCard } from "@/data/types";

const BRAND_BG: Record<string, string> = { mada: "linear-gradient(135deg,#00733C,#0A8F6A)", visa: "linear-gradient(135deg,#1A1F71,#2B3A9E)", mastercard: "linear-gradient(135deg,#C2410C,#EA580C)", amex: "linear-gradient(135deg,#1F6FEB,#2563EB)" };

/** How soon a card expires, from MM/YY vs today — "expires soon" within 30 days (current or next month). */
function expiresSoon(exp: string, today: string): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(exp.trim()); if (!m) return false;
  const expM = (2000 + Number(m[2])) * 12 + (Number(m[1]) - 1);
  const [ty, tm] = today.split("-").map(Number);
  const nowM = ty * 12 + (tm - 1);
  return expM >= nowM && expM - nowM <= 1;
}

/** Settings → Payment methods (P1 §3.5) — admins only; the saved cards, default, add-card. */
export default function PaymentMethods() {
  const { t } = useApp();
  const config = useConfig();
  const data = useApi(["get_billing_settings"], api.get_billing_settings).data;
  const [addOpen, setAddOpen] = useState(false);
  if (!data || !config) return null;

  return (
    <div className="w-full p-4 md:p-6 space-y-5">
      <PageHeader title={t("bset_payment_methods")} />
      <Card><CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">{t("bset_default_helper")}</p>
          <Button size="sm" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> {t("bset_add_card")}</Button>
        </div>
        <div className="space-y-2">
          {data.cards.map((c) => <CardRow key={c.id} c={c} soon={expiresSoon(c.exp, config.today)} active={data.subscription_active} />)}
        </div>
      </CardContent></Card>
      {addOpen && <AddCardDialog onClose={() => setAddOpen(false)} />}
    </div>
  );
}

function CardRow({ c, soon, active }: { c: SavedCard; soon: boolean; active: boolean }) {
  const { t } = useApp();
  const cannotRemove = c.is_default && active;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3">
      <span className="grid h-9 w-14 shrink-0 place-items-center rounded-md text-[11px] font-bold uppercase text-white" style={{ background: BRAND_BG[c.brand] ?? "#334155" }}>{c.brand}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">•••• {c.last4}
          {c.is_default && <Pill className="bg-primary/15 text-primary">{t("bset_default")}</Pill>}
          {soon && <Pill className="bg-warning/15 text-warning">{t("bset_expires_soon")}</Pill>}
        </div>
        <div className="text-xs text-muted-foreground">{t("bset_expiry")} {c.exp} · {c.bank}</div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" className="!rounded-lg" aria-label={t("menu")}><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled={c.is_default} onClick={async () => { await api.bs_make_default(c.id); toast.success(t("bset_default")); }}><Check className="h-4 w-4" /> {t("bset_make_default")}</DropdownMenuItem>
          {cannotRemove ? (
            <TooltipProvider><Tooltip><TooltipTrigger asChild>
              <div><DropdownMenuItem disabled className="!text-muted-foreground"><X className="h-4 w-4" /> {t("bset_remove")}</DropdownMenuItem></div>
            </TooltipTrigger><TooltipContent>{t("bset_remove_default_tip")}</TooltipContent></Tooltip></TooltipProvider>
          ) : (
            <DropdownMenuItem className="!text-destructive" onClick={async () => { await api.bs_remove_card(c.id); toast.success(t("bset_remove")); }}><X className="h-4 w-4" /> {t("bset_remove")}</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function AddCardDialog({ onClose }: { onClose: () => void }) {
  const { t } = useApp();
  const cf = useCardForm("SA", true);
  const add = async () => {
    await api.bs_add_card({ brand: cf.brand === "unknown" ? "visa" : cf.brand, last4: cf.last4, exp: cf.exp || "12/29", bank: cf.bank ?? "—" });
    onClose(); toast.success(t("bset_add_card"));
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="flex max-h-[calc(100dvh-4rem)] max-w-md flex-col">
        <DialogHeader><DialogTitle>{t("bset_add_card_title")}</DialogTitle></DialogHeader>
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">{cf.node}</div>
        <DialogFooter>
          <Button variant="text" onClick={onClose}>{t("cancel")}</Button>
          <Button disabled={!cf.valid} onClick={add}>{t("bset_add_card")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
