import { useState } from "react";
import { Input, Checkbox, Label } from "@solvfast/ui";
import { Lock, CreditCard } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";

export interface PaymentState {
  usingNew: boolean; valid: boolean;
  code: string; codeValid: boolean;
  node: React.ReactNode; verifyNode: React.ReactNode;
  chosenId?: string;   // the saved-card id when paying with a saved card (undefined for a new card)
  save: boolean;       // "save for next time" was ticked on a new card
  newCard: { last4: string; exp: string };  // the new card entered (for persisting)
}

/** Secure card payment inside the stepper (S1 §1.3). Returns the method UI + whether a new card needs 3-D Secure.
 * `cardOnly` (Update payment method, §1.4) hides the saved-card choice and always collects a new card. */
export function usePayment(cardOnly = false): PaymentState {
  const { t } = useApp();
  const cards = useApi(["get_billing_settings"], api.get_billing_settings).data?.cards ?? [];
  const defaultId = cards.find((c) => c.is_default)?.id ?? cards[0]?.id;
  const [sel, setSel] = useState<string>("");  // a saved-card id, or "new"
  const chosen = cardOnly || cards.length === 0 ? "new" : (sel || defaultId || "new");
  const another = chosen === "new";
  const [num, setNum] = useState(""); const [exp, setExp] = useState(""); const [cvc, setCvc] = useState("");
  const [name, setName] = useState(""); const [save, setSave] = useState(false);
  const [code, setCode] = useState("");

  const digits = num.replace(/\s/g, "");
  const valid = !another || (digits.length >= 12 && exp.length >= 4 && cvc.length >= 3 && name.trim().length > 0);
  const codeValid = code.replace(/\D/g, "").length === 6;
  const fmtNum = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
  const fmtExp = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

  const node = (
    <div className="space-y-2">
      {!cardOnly && cards.length > 0 && <>
        <div className="text-sm font-medium">{t("pay_method")}</div>
        {/* Saved cards first, the default pre-selected (B-settings checkout) */}
        {cards.map((c) => (
          <label key={c.id} className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${chosen === c.id ? "border-primary bg-primary/5" : "border-border"}`}>
            <input type="radio" checked={chosen === c.id} onChange={() => setSel(c.id)} />
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            <span className="font-mono">•••• {c.last4} · {c.exp}</span>
            <span className="text-muted-foreground">· {c.bank}</span>
            {c.is_default && <span className="ms-auto rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary">{t("bset_default")}</span>}
          </label>
        ))}
        <label className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${another ? "border-primary bg-primary/5" : "border-border"}`}>
          <input type="radio" checked={another} onChange={() => setSel("new")} /> + {t("pay_another_card")}
        </label>
      </>}
      {another && (
        <div className="space-y-2 rounded-xl border border-border p-3">
          <div className="flex items-center gap-1.5 text-sm font-medium"><Lock className="h-3.5 w-3.5" /> {t("pay_card_details")}</div>
          <div className="space-y-1.5">
            <Label htmlFor="cc-num">{t("pay_card_number")}</Label>
            <Input id="cc-num" inputMode="numeric" value={num} onChange={(e) => setNum(fmtNum(e.target.value))} placeholder="4242 4242 4242 4242" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5"><Label htmlFor="cc-exp">{t("pay_expiry")}</Label><Input id="cc-exp" value={exp} onChange={(e) => setExp(fmtExp(e.target.value))} placeholder="MM / YY" /></div>
            <div className="space-y-1.5"><Label htmlFor="cc-cvc">{t("pay_cvc")}</Label><Input id="cc-cvc" type="password" inputMode="numeric" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="•••" /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="cc-name">{t("pay_name_on_card")}</Label><Input id="cc-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground"><Checkbox checked={save} onCheckedChange={(v) => setSave(!!v)} /> {t("pay_save_next")}</label>
        </div>
      )}
      <p className="flex items-start gap-1.5 pt-1 text-xs text-muted-foreground"><Lock className="mt-0.5 h-3 w-3 shrink-0" /> {t("pay_secure_note")}</p>
    </div>
  );

  const verifyNode = (
    <div className="space-y-3 text-center">
      <Lock className="mx-auto h-10 w-10 text-primary" />
      <div className="font-semibold">{t("pay_verify_title")}</div>
      <p className="text-sm text-muted-foreground">{t("pay_verify_desc")}</p>
      <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="••••••" className="mx-auto max-w-40 text-center text-lg tracking-[0.4em]" />
    </div>
  );

  return { usingNew: another, valid, code, codeValid, node, verifyNode, chosenId: another ? undefined : chosen, save, newCard: { last4: digits.slice(-4), exp } };
}
