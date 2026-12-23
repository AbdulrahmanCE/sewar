import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Button, Textarea, Input, Label, Pill } from "@solvfast/ui";
import { Info, Clock, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { fill } from "@/lib/interpolate";
import { fmtSar } from "@/lib/format";
import { Stepper } from "@/components/purchase/Stepper";
import { teamHoursPrice } from "@/lib/onboarding/pricing";
import { vatFor } from "@/lib/onboarding/geo";
import { usePayment } from "@/components/purchase/payment";

export type HelpType = "question" | "connect_system" | "new_connection" | "move_data" | "setup_module";
const HANDS_ON: HelpType[] = ["connect_system", "move_data", "setup_module"];
const TYPES: HelpType[] = ["question", "connect_system", "new_connection", "move_data", "setup_module"];

export interface HelpRequestPrefill {
  type: HelpType;
  typeLocked?: boolean;       // skip the Type step; show a chip + Change
  detail?: string;            // the chip's second half, e.g. the provider "ZATCA" or module "Contacts"
  providerKey?: string;
  moduleKey?: string;
  message?: string;
  excerpt?: string;           // the chat excerpt attached to a Question (I6)
  requestId?: string;         // reopen an existing new-connection request to book hands-on time
  reopen?: boolean;           // start on the first hands-on step (the team-reply "Book our team")
}
export interface HelpRequestResult { kind: "sent" | "booked"; id: string; type: HelpType; name?: string; date?: string; time?: string; left?: number; newConnection?: boolean }

const SLOTS = ["10:00", "12:00", "14:00"];
const VAT = vatFor("SA");
function nextWorkingDays(todayISO: string, n: number): string[] {
  const out: string[] = []; const d = new Date((todayISO || "2026-11-13") + "T00:00:00");
  while (out.length < n) { d.setDate(d.getDate() + 1); const dow = d.getDay(); if (dow !== 5 && dow !== 6) out.push(d.toISOString().slice(0, 10)); }
  return out;
}
const WD = { ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };
const MON = { ar: ["ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف", "ديس"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
const fmtDay = (iso: string, lang: "ar" | "en") => { const d = new Date(iso + "T00:00:00"); return `${WD[lang][d.getDay()]} ${d.getDate()} ${MON[lang][d.getMonth()]}`; };

/**
 * The one New-request stepper (I12) — Help → Requests and every implementation help entry point open this, as a
 * popup. Steps: Type (skipped when preset) → Details → (hands-on only: Team hours → Pick a time). Question and
 * New connection end at Details with "Send request"; the three hands-on types end at Book.
 */
export function HelpRequestFlow({ open, onOpenChange, prefill, onResult }: {
  open: boolean; onOpenChange: (v: boolean) => void; prefill: HelpRequestPrefill; onResult?: (r: HelpRequestResult) => void;
}) {
  const { t, language } = useApp();
  const lang = language === "ar" ? "ar" : "en";
  const th = useApi(["get_team_hours"], api.get_team_hours).data;
  const today = useApi(["get_bootstrap"], api.get_bootstrap).data?.config?.today ?? "2026-11-13";
  const pay = usePayment();

  const [type, setType] = useState<HelpType>(prefill.type);
  const [locked, setLocked] = useState(!!prefill.typeLocked);
  const [message, setMessage] = useState(prefill.message ?? "");
  // new-connection fields
  const [sysName, setSysName] = useState(prefill.detail ?? "");
  const [link, setLink] = useState(""); const [what, setWhat] = useState("");
  const [attachDraft, setAttachDraft] = useState(""); const [attachments, setAttachments] = useState<string[]>([]);
  // move-data fields
  const [where, setWhere] = useState(""); const [size, setSize] = useState(""); const [sample, setSample] = useState<string>("");
  const [hours, setHours] = useState<5 | 10>(prefill.type === "move_data" ? 10 : 5);
  const [slot, setSlot] = useState("");
  const [busy, setBusy] = useState(false);

  const left = th?.left ?? 0;
  const handsOn = HANDS_ON.includes(type);
  // While the balance is still loading, assume it's enough (skip the Pay step) so a client with hours never sees a
  // Pay flash. Once loaded with no hours, the Hours step is inserted before Time.
  const needHours = handsOn && th !== undefined && left <= 0;

  // The step sequence depends on the type (and whether hours are already enough).
  const seq = useMemo(() => {
    const s: ("type" | "details" | "hours" | "time")[] = [];
    if (!locked) s.push("type");
    s.push("details");
    if (handsOn) { if (needHours) s.push("hours"); s.push("time"); }
    return s;
  }, [locked, handsOn, needHours]);
  // Reopen (a team reply's "Book our team") starts on the first hands-on step. Computed from a best-effort initial
  // sequence; if hours turn out to be enough, `cur` below simply maps onto the Time step.
  const [idx, setIdx] = useState(() => {
    if (!prefill.reopen) return 0;
    const s: string[] = [];
    if (!prefill.typeLocked) s.push("type");
    s.push("details");
    if (HANDS_ON.includes(prefill.type)) { s.push("hours"); s.push("time"); }
    const i = s.indexOf("hours");
    return i >= 0 ? i : Math.max(0, s.indexOf("time"));
  });
  const cur = Math.min(idx, seq.length - 1);   // keep in range if the sequence shrinks
  const stepKey = seq[cur] ?? "details";

  const isLastSend = !handsOn && stepKey === "details";
  const price = teamHoursPrice(hours); const total = Math.round(price * (1 + VAT) * 100) / 100;
  const suggested: 5 | 10 = type === "move_data" ? 10 : 5;

  function close(v: boolean) { if (!v) { setIdx(0); } onOpenChange(v); }
  const detailsValid = type === "new_connection" ? sysName.trim().length > 0
    : type === "move_data" ? where.trim().length > 0
    : message.trim().length > 0;

  function finish(r: HelpRequestResult) {
    // In a chat context the opener confirms; everywhere else (Sessions / dashboard / Overview) we toast here.
    if (onResult) onResult(r);
    else if (r.kind === "booked") toast.success(fill(t("thf_booked"), { date: r.date ?? "", tz: t("thf_tz"), n: r.left ?? 0 }));
    else toast.success(fill(r.newConnection ? t("i7_rs_sent") : t("hr_sent"), { id: r.id }));
    close(false);
  }
  async function buyAndNext() {
    setBusy(true);
    try { await api.buy_team_hours(hours, pay.chosenId); setIdx((i) => i + 1); }
    finally { setBusy(false); }
  }
  async function sendRequest() {
    setBusy(true);
    try {
      if (type === "new_connection") {
        const res = await api.request_system({ name: sysName, link, what, moduleKey: prefill.moduleKey, attachments });
        finish({ kind: "sent", id: res.id, type, name: res.name, newConnection: true });
      } else {
        const res = await api.impl_ask_expert(prefill.moduleKey ?? "", message, "question", prefill.excerpt);
        finish({ kind: "sent", id: res.id, type });
      }
    } finally { setBusy(false); }
  }
  async function book() {
    if (!slot) return;
    setBusy(true);
    try {
      const msg = type === "move_data" ? [message, where && `${t("hr_md_where")}: ${where}`, size && `${t("hr_md_size")}: ${size}`].filter(Boolean).join("\n") : message;
      const res = await api.book_team_session({ topic: type, message: msg, moduleKey: prefill.moduleKey, providerKey: prefill.providerKey, requestId: prefill.requestId, slot });
      finish({ kind: "booked", id: res.request_id ?? "", type, date: `${fmtDay(slot.split("|")[0], lang)}, ${res.time}`, time: res.time, left: res.left });
    } finally { setBusy(false); }
  }

  const stepLabels = seq.map((k) => ({ key: k, label: t(`hr_step_${k}`) }));

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("hr_new_request")}</DialogTitle>
          {seq.length > 1 && <DialogDescription asChild><div className="pt-1"><Stepper steps={stepLabels} current={cur} /></div></DialogDescription>}
        </DialogHeader>

        {/* Preset type chip + Change (shown whenever the Type step is skipped) */}
        {locked && stepKey !== "type" && (
          <div className="flex items-center gap-2 text-sm">
            <Pill className="bg-primary/10 text-primary">{t(`hr_type_${type}`)}{prefill.detail ? ` · ${prefill.detail}` : ""}</Pill>
            <button className="text-primary hover:underline" onClick={() => { setLocked(false); setIdx(0); }}>{t("hr_change")}</button>
          </div>
        )}

        {stepKey === "type" && (
          <div className="space-y-2">
            <div className="text-sm font-medium">{t("hr_pick_type")}</div>
            <div className="grid gap-2">
              {TYPES.map((k) => (
                <button key={k} onClick={() => { setType(k); setLocked(true); setIdx(0); }} className={`rounded-xl border p-3 text-start ${type === k ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                  <div className="text-sm font-semibold">{t(`hr_type_${k}`)}</div>
                  <div className="text-xs text-muted-foreground">{t(`hr_type_${k}_d`)}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {stepKey === "details" && (
          <div className="space-y-3">
            {type === "new_connection" ? (<>
              <div className="space-y-1.5"><Label htmlFor="hr-name">{t("i7_rs_name")} *</Label><Input id="hr-name" value={sysName} onChange={(e) => setSysName(e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="hr-link">{t("i7_rs_link")}</Label><Input id="hr-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" /></div>
              <div className="space-y-1.5"><Label htmlFor="hr-what">{t("i7_rs_what")}</Label><Textarea id="hr-what" rows={2} value={what} onChange={(e) => setWhat(e.target.value)} placeholder={t("i7_rs_what_ph")} /></div>
              <Attach t={t} draft={attachDraft} setDraft={setAttachDraft} items={attachments} setItems={setAttachments} label={t("i7_rs_attach")} />
              <p className="flex items-start gap-1.5 rounded-lg bg-muted/50 p-2 text-[13px] text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t("i7_rs_note")}</p>
            </>) : type === "move_data" ? (<>
              <div className="space-y-1.5"><Label htmlFor="hr-where">{t("hr_md_where")} *</Label><Input id="hr-where" value={where} onChange={(e) => setWhere(e.target.value)} placeholder={t("hr_md_where_ph")} /></div>
              <div className="space-y-1.5"><Label htmlFor="hr-size">{t("hr_md_size")}</Label><Input id="hr-size" value={size} onChange={(e) => setSize(e.target.value)} placeholder={t("hr_md_size_ph")} /></div>
              <Attach t={t} draft={attachDraft} setDraft={setAttachDraft} items={sample ? [sample] : []} setItems={(f) => setSample(f[f.length - 1] ?? "")} label={t("hr_md_sample")} single />
            </>) : (
              <div className="space-y-1.5"><Label>{t("thf_message_label")}</Label><Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("thf_message_ph")} rows={3} autoFocus /></div>
            )}
          </div>
        )}

        {stepKey === "hours" && (
          <div className="space-y-3">
            <div className="text-sm font-medium">{t("thf_choose")}</div>
            <div className="grid grid-cols-2 gap-2">
              {([5, 10] as const).map((h) => (
                <button key={h} onClick={() => setHours(h)} className={`rounded-xl border p-3 text-start ${hours === h ? "border-primary bg-primary/5" : "border-border"}`}>
                  <div className="flex items-center justify-between"><span className="font-semibold">{t(h === 5 ? "thf_5h_title" : "thf_10h_title")}</span>{suggested === h && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary">{t("thf_suggested")}</span>}</div>
                  <div className="mt-1 text-sm">{fill(t("thf_plus_vat"), { price: fmtSar(teamHoursPrice(h), language) })}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{t(h === 5 ? "thf_5h_sub" : "thf_10h_sub")}</div>
                </button>
              ))}
            </div>
            {pay.node}
            <p className="flex items-start gap-1.5 rounded-lg bg-muted/50 p-2 text-[13px] text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t("thf_disclaimer")}</p>
            <div className="flex items-center justify-between text-sm font-semibold"><span>{t("thf_total")}</span><span>{fmtSar(total, language)}</span></div>
          </div>
        )}

        {stepKey === "time" && (
          <div className="space-y-2">
            {left > 0 && <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-2 text-sm"><Clock className="h-4 w-4 text-primary" /> {fill(t("thf_have_hours"), { n: left })}</div>}
            {nextWorkingDays(today, 5).map((day) => (
              <div key={day} className="flex items-center gap-2">
                <div className="w-28 shrink-0 text-sm text-muted-foreground">{fmtDay(day, lang)}</div>
                <div className="flex flex-1 gap-2">
                  {SLOTS.map((s) => { const v = `${day}|${s}`; return <button key={s} onClick={() => setSlot(v)} className={`flex-1 rounded-lg border py-1.5 text-sm ${slot === v ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"}`}>{s}</button>; })}
                </div>
              </div>
            ))}
          </div>
        )}

        <DialogFooter>
          {cur > 0 && stepKey !== "type" && <Button variant="text" onClick={() => setIdx((i) => Math.max(0, i - 1))}>{language === "ar" ? "رجوع" : "Back"}</Button>}
          {stepKey === "details" && (isLastSend
            ? <Button disabled={busy || !detailsValid} onClick={sendRequest}>{t("hr_send")}</Button>
            : <Button disabled={!detailsValid} onClick={() => setIdx((i) => i + 1)}>{t("thf_next")}</Button>)}
          {stepKey === "hours" && <Button disabled={busy || !pay.valid} onClick={buyAndNext}>{t("thf_pay")}</Button>}
          {stepKey === "time" && <Button disabled={busy || !slot} onClick={book}>{t("thf_book")}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Attach({ t, draft, setDraft, items, setItems, label, single }: {
  t: (k: string) => string; draft: string; setDraft: (v: string) => void; items: string[]; setItems: (v: string[]) => void; label: string; single?: boolean;
}) {
  return (
    <div className="space-y-1.5"><Label>{label}</Label>
      <div className="flex flex-wrap items-center gap-2">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("sup_attach_placeholder")} className="max-w-[200px]" />
        <Button variant="secondary" size="sm" onClick={() => { if (draft.trim()) { setItems(single ? [draft.trim()] : [...items, draft.trim()]); setDraft(""); } }}><Paperclip className="h-4 w-4" /> {t("sup_attach")}</Button>
        {items.map((a) => <Pill key={a} className="bg-muted text-muted-foreground">{a}</Pill>)}
      </div>
    </div>
  );
}
