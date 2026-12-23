import { useRef, useState } from "react";
import { Button, Input, Label, Pill } from "@solvfast/ui";
import { Lock, Eye, EyeOff, Upload, Wrench } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import * as api from "@/services/api";
import { fill } from "@/lib/interpolate";
import { loc as fmtLoc } from "@/lib/format";
import type { Loc } from "@/data/types";

/** §4.3 — one system per phase-1 key: listed systems get a secure card; anything else is built for the client. */
interface SysMeta { name: Loc; listed: boolean; fields?: { key: string; label: Loc }[] }
const L = (ar: string, en: string): Loc => ({ ar, en });
const META: Record<string, SysMeta> = {
  whatsapp: { name: L("واتساب للأعمال", "WhatsApp Business"), listed: true, fields: [{ key: "token", label: L("رمز الوصول", "Access token") }, { key: "phone_id", label: L("معرّف الرقم", "Phone number ID") }] },
  stripe: { name: L("سترايب", "Stripe"), listed: true, fields: [{ key: "api_key", label: L("مفتاح API", "API key") }, { key: "account", label: L("معرّف الحساب", "Account ID") }] },
  email: { name: L("البريد", "Email"), listed: true, fields: [{ key: "smtp", label: L("خادم SMTP", "SMTP server") }, { key: "password", label: L("كلمة المرور", "Password") }] },
  instagram: { name: L("إنستغرام", "Instagram"), listed: true, fields: [{ key: "token", label: L("رمز الوصول", "Access token") }] },
  accounting: { name: L("نظام محاسبة", "Accounting system"), listed: false },
  sheets: { name: L("جداول بيانات", "Spreadsheets"), listed: false },
};
const metaFor = (key: string): SysMeta => META[key] ?? { name: L(key, key), listed: false };
/** A readable "WhatsApp, Stripe and an accounting system" list for the intro line. */
export const systemsLabel = (keys: string[], language: "ar" | "en"): string =>
  keys.map((k) => fmtLoc(metaFor(k).name, language)).join(language === "ar" ? "، " : ", ");

/**
 * I12 §4.3 — in the Connectors module, Senaiy connects each system the client named, one secure card after
 * another; an unlisted system gets a "we'll build it" file card. Self-contained: walks its own list.
 */
export default function ConnectSequence({ systems }: { systems: string[] }) {
  const { t, language } = useApp();
  const loc = (l: Loc) => fmtLoc(l, language);
  const [i, setI] = useState(0);
  const [doneList, setDoneList] = useState<{ name: string; built: boolean }[]>([]);
  const advance = (name: string, built: boolean) => { setDoneList((p) => [...p, { name, built }]); setI((n) => n + 1); };

  return (
    <div className="space-y-2">
      {doneList.map((d, k) => (
        <div key={k} className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm">
          {d.built ? <Wrench className="h-4 w-4 text-info" /> : <Lock className="h-4 w-4 text-success" />}
          <span className="font-medium">{d.name}</span>
          <Pill className={d.built ? "ms-auto bg-info/15 text-info" : "ms-auto bg-success/15 text-success"}>{d.built ? t("cs_being_built") : t("cs_connected")}</Pill>
        </div>
      ))}
      {i < systems.length && (() => {
        const meta = metaFor(systems[i]);
        return meta.listed
          ? <SecureConnect key={systems[i]} sysKey={systems[i]} name={loc(meta.name)} fields={meta.fields ?? []} onDone={() => advance(loc(meta.name), false)} />
          : <UnlistedConnect key={systems[i]} name={loc(meta.name)} onDone={() => advance(loc(meta.name), true)} />;
      })()}
      {i >= systems.length && systems.length > 0 && <div className="text-sm text-muted-foreground">{t("cs_all_done")}</div>}
    </div>
  );
}

function SecureConnect({ sysKey, name, fields, onDone }: { sysKey: string; name: string; fields: { key: string; label: Loc }[]; onDone: () => void }) {
  const { t, language } = useApp();
  const loc = (l: Loc) => fmtLoc(l, language);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [show, setShow] = useState<Record<string, boolean>>({});
  const [phase, setPhase] = useState<"form" | "testing">("form");
  const ready = fields.every((f) => (vals[f.key] ?? "").trim());
  const save = async () => {
    setPhase("testing");
    await api.impl_add_connection(sysKey);         // dedupes by provider_key
    await api.impl_connection_connected(sysKey);   // matches by provider_key → marks it connected
    setTimeout(onDone, 1000);
  };
  return (
    <div className="rounded-2xl border border-border bg-muted/30 p-3.5">
      <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Lock className="h-4 w-4 text-muted-foreground" /> {fill(t("cs_connect_title"), { name })}</div>
      {phase === "testing" ? (
        <p className="text-sm text-muted-foreground">{t("cs_testing")}</p>
      ) : (
        <>
          <div className="space-y-2">
            {fields.map((f) => (
              <div key={f.key} className="space-y-1">
                <Label htmlFor={`cs-${f.key}`} className="text-xs">{loc(f.label)}</Label>
                <div className="relative">
                  <Input id={`cs-${f.key}`} type={show[f.key] ? "text" : "password"} value={vals[f.key] ?? ""} onChange={(e) => setVals((p) => ({ ...p, [f.key]: e.target.value }))} className="pe-9" />
                  <button type="button" aria-label="toggle" onClick={() => setShow((s) => ({ ...s, [f.key]: !s[f.key] }))} className="absolute inset-y-0 end-2 grid place-items-center text-muted-foreground">
                    {show[f.key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">{t("p1_secure_note_default")}</p>
          <div className="mt-2"><Button size="sm" disabled={!ready} onClick={save}>{t("p1_secure_save")}</Button></div>
        </>
      )}
    </div>
  );
}

function UnlistedConnect({ name, onDone }: { name: string; onDone: () => void }) {
  const { t } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="rounded-2xl border border-border bg-card p-3.5">
      <div className="mb-1 flex items-center gap-1.5 text-sm font-semibold"><Wrench className="h-4 w-4 text-muted-foreground" /> {fill(t("cs_connect_title"), { name })}</div>
      <p className="text-[13px] text-muted-foreground">{t("cs_unlisted_q")}</p>
      <div className="mt-2 flex items-center gap-2">
        <input ref={fileRef} type="file" className="hidden" onChange={onDone} />
        <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> {t("cs_upload")}</Button>
        <Button size="sm" variant="text" onClick={onDone}>{t("cs_skip")}</Button>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">{t("cs_building")}</p>
    </div>
  );
}
