import { useState, useEffect } from "react";
import { Button, Pill, Input, Label, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, cn } from "@solvfast/ui";
import { Check, Sparkles, KeyRound, Plus } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc as fmtLoc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { CONNECTORS, type Connector } from "@/lib/implementation/connectors";
import { TOOL_OPTS } from "@/data/implPhase1";
import OptIcon from "@/components/implementation/OptIcon";
import type { ImplPaidItem, Loc } from "@/data/types";

const L = (ar: string, en: string): Loc => ({ ar, en });
/** Short "does" + "why" copy for the systems the client named in phase 1 (I15 §5). */
const TOOL_META: Record<string, { does: Loc; why: Loc }> = {
  whatsapp: { does: L("راسل العملاء على واتساب", "Message customers on WhatsApp"), why: L("تصل إلى عملائك على واتساب", "You reach customers on WhatsApp") },
  stripe: { does: L("مدفوعات البطاقات", "Take card payments"), why: L("تستخدم سترايب للمدفوعات", "You use Stripe for payments") },
  paypal: { does: L("مدفوعات باي بال", "PayPal payments"), why: L("تستخدم باي بال", "You use PayPal") },
  mada: { does: L("مدفوعات مدى", "Mada payments"), why: L("تستخدم مدى", "You use Mada") },
  tabby: { does: L("التقسيط", "Buy now, pay later"), why: L("تستخدم تابي", "You use Tabby") },
  tamara: { does: L("التقسيط", "Buy now, pay later"), why: L("تستخدم تمارا", "You use Tamara") },
  gcal: { does: L("مزامنة الحجوزات", "Sync bookings"), why: L("تستخدم تقويم جوجل", "You use Google Calendar") },
  outlook: { does: L("البريد والتقويم", "Email and calendar"), why: L("تستخدم أوتلوك", "You use Outlook") },
  quickbooks: { does: L("المحاسبة", "Accounting"), why: L("تستخدم كويك بوكس", "You use QuickBooks") },
  zoho: { does: L("أدوات الأعمال", "Business tools"), why: L("تستخدم زوهو", "You use Zoho") },
  excel: { does: L("جداول البيانات", "Spreadsheets"), why: L("تستخدم ملفات إكسل", "You use Excel sheets") },
};

/** I15 §5 — Connectors: "From your answers" (the tools named in phase 1) first, then "More connectors". */
export default function ConnectorsPage({ demo, testMode, onNotListed, highlight }: {
  moduleKey: string; demo?: { kind: "pulse" | "pay"; nonce: number }; goLive?: boolean; testMode?: boolean;
  onNotListed?: () => void; highlight?: string | null;
}) {
  const { t, language } = useApp();
  const loc = (l: Loc) => fmtLoc(l, language);
  const impl = useApi(["get_impl_state"], api.get_impl_state).data;
  const items = useApi(["get_impl_items"], api.get_impl_items).data?.items ?? [];
  const [setupItem, setSetupItem] = useState<{ key: string; name: string } | null>(null);
  const [pulseKey, setPulseKey] = useState<string | null>(null);
  const itemFor = (key: string): ImplPaidItem | undefined => items.find((i) => i.provider_key === key);
  const isConnected = (key: string) => { const it = itemFor(key); return it?.status === "connected" || it?.status === "live"; };

  useEffect(() => {
    if (!demo || demo.kind !== "pulse") return;
    setPulseKey("zatca"); const h = setTimeout(() => setPulseKey(null), 2000); return () => clearTimeout(h);
  }, [demo?.nonce]);  // eslint-disable-line react-hooks/exhaustive-deps

  const mineKeys = (impl?.phase1_answers?.tools ?? []).filter((k) => TOOL_OPTS.some((o) => o.key === k));
  const mine = mineKeys.map((k) => ({ key: k, name: loc(TOOL_OPTS.find((o) => o.key === k)!.label), meta: TOOL_META[k] }));
  const connectedN = mine.filter((m) => isConnected(m.key)).length;

  async function openSecure(key: string, name: string) {
    if (testMode) { toast(fill(t("iw_not_sent"), { what: name }), { id: "impl-toast" }); return; }
    await api.impl_add_connection(key);
    setSetupItem({ key, name });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{t("i7_connectors_title")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("i7_connectors_sub")}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={onNotListed}><Plus className="h-4 w-4" /> {t("cn_not_listed")}</Button>
      </div>

      {mine.length > 0 && (
        <div>
          <div className="mb-2.5 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground"><Sparkles className="h-3.5 w-3.5" /> {t("cn_from_answers")} <span className="font-normal normal-case tracking-normal">{fill(t("cn_connected_count"), { n: connectedN, m: mine.length })}</span></div>
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {mine.map((m) => {
              const on = isConnected(m.key);
              return (
                <div key={m.key} className={cn("flex flex-col gap-2.5 rounded-[14px] border p-3.5 transition", on ? "border-success/45 bg-success/[0.06]" : "border-warning/40 bg-warning/[0.05]", highlight === m.key && "ring-2 ring-primary")}>
                  <div className="flex items-center gap-2.5">
                    <OptIcon brand={TOOL_OPTS.find((o) => o.key === m.key)?.brand} className="h-9 w-9 rounded-[9px] text-base" />
                    <div className="min-w-0"><div className="truncate text-sm font-semibold">{m.name}</div><div className="truncate text-xs text-muted-foreground">{m.meta ? loc(m.meta.does) : ""}</div></div>
                  </div>
                  {m.meta && <Pill className="w-fit bg-info/12 text-info"><Sparkles className="me-1 inline h-3 w-3" /> {loc(m.meta.why)}</Pill>}
                  <div className="mt-auto flex items-center justify-between">
                    {on ? <><Pill className="bg-success/15 text-success"><Check className="me-1 inline h-3 w-3" /> {t("cn_connected")}</Pill><Button variant="text" size="sm" onClick={() => openSecure(m.key, m.name)}>{t("cn_manage")}</Button></>
                      : <><Pill className="bg-warning/15 text-warning"><KeyRound className="me-1 inline h-3 w-3" /> {t("cn_needs_keys")}</Pill><Button size="sm" onClick={() => openSecure(m.key, m.name)}>{t("cn_connect")}</Button></>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="mb-2.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{t("cn_more")}</div>
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {CONNECTORS.map((c) => {
            const on = isConnected(c.key);
            return (
              <div key={c.key} className={cn("flex flex-col gap-2.5 rounded-[14px] border border-border bg-foreground/[0.03] p-3.5", pulseKey === c.key && "ring-2 ring-primary ring-offset-2 ring-offset-background animate-pulse")}>
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[9px] text-sm font-bold text-white" style={{ background: c.color }}>{c.initial}</span>
                  <div className="min-w-0"><div className="truncate text-sm font-semibold">{loc(c.name)}</div><div className="truncate text-xs text-muted-foreground">{loc(c.does)}</div></div>
                </div>
                <div className="mt-auto flex justify-end">
                  {on ? <Pill className="bg-success/15 text-success"><Check className="me-1 inline h-3 w-3" /> {t("cn_connected")}</Pill>
                    : <Button variant="secondary" size="sm" onClick={() => openSecure(c.key, loc(c.name))}>{t("cn_connect")}</Button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {setupItem && <SetupDialog providerKey={setupItem.key} name={setupItem.name} onClose={() => setSetupItem(null)} />}
    </div>
  );
}

/** The provider's secure fields, then "Save & test" → Connected (updates the store, so the card + chat agree). */
function SetupDialog({ providerKey, name, onClose }: { providerKey: string; name: string; onClose: () => void }) {
  const { t } = useApp();
  const [key, setKey] = useState("");
  const [account, setAccount] = useState("");
  const [phase, setPhase] = useState<"form" | "testing" | "connected">("form");
  const ready = key.trim().length > 0 && account.trim().length > 0;
  const test = async () => {
    setPhase("testing");
    await new Promise((r) => setTimeout(r, 1200));
    await api.impl_connection_connected(providerKey);
    setPhase("connected");
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{fill(t("i7_setup_title"), { name })}</DialogTitle></DialogHeader>
        {phase === "connected" ? (
          <div className="space-y-2 py-2 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/15 text-success"><Check className="h-6 w-6" /></div>
            <p className="text-sm font-medium">{t("i7_connected_popup")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="cf-key">{t("i7_api_key")}</Label><Input id="cf-key" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="•••••••••" disabled={phase === "testing"} /></div>
            <div className="space-y-1.5"><Label htmlFor="cf-acct">{t("i7_account_id")}</Label><Input id="cf-acct" type="password" value={account} onChange={(e) => setAccount(e.target.value)} disabled={phase === "testing"} /></div>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-success" /> {t("p1_secure_note_default")}</p>
          </div>
        )}
        <DialogFooter>
          {phase === "connected"
            ? <Button className="ms-auto" onClick={onClose}>{t("i7_done")}</Button>
            : <Button className="ms-auto" disabled={!ready || phase === "testing"} onClick={test}>{phase === "testing" ? t("i7_testing") : t("p1_secure_save")}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export type { Connector };
