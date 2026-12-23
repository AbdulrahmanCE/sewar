import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Input, Label } from "@solvfast/ui";
import { Building2, Upload, Mail, Plus, X, FileText } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import type { CompanyDetails } from "@/data/types";

type K = keyof CompanyDetails;

async function readImage(file: File): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(file); });
}

/** Settings → Company (P1 §3.4) — admins only; company identity, legal & tax, invoice recipients. */
export default function Company() {
  const { t } = useApp();
  const navigate = useNavigate();
  const data = useApi(["get_billing_settings"], api.get_billing_settings).data;
  const [vals, setVals] = useState<CompanyDetails | null>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  if (!data) return null;
  const company = data.company;
  const v = vals ?? company;
  const set = (k: K, val: string) => setVals({ ...v, [k]: val });
  const dirty = (keys: K[]) => keys.some((k) => String(v[k] ?? "") !== String(company[k] ?? ""));
  const save = async (keys: K[]) => { await api.bs_update_company_full(Object.fromEntries(keys.map((k) => [k, v[k]]))); setVals(null); toast.success(t("saved_toast")); };
  const pickLogo = async (f?: File) => { if (f) { const logo = await readImage(f); await api.bs_update_company_full({ logo }); toast.success(t("saved_toast")); } };

  return (
    <div className="w-full p-4 md:p-6 space-y-5">
      <PageHeader title={t("bset_company")} />

      {/* Company identity */}
      <Card><CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[16px] font-bold"><Building2 className="h-5 w-5 text-primary" /> {t("bset_company")}</h2>
          <Button size="sm" disabled={!dirty(["name", "industry", "country", "city"])} onClick={() => save(["name", "industry", "country", "city"])}>{t("save")}</Button>
        </div>
        <div className="flex items-center gap-3">
          <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/svg+xml" className="hidden" onChange={(e) => pickLogo(e.target.files?.[0])} />
          <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted">{company.logo ? <img src={company.logo} alt="" className="h-full w-full object-contain" /> : <Building2 className="h-6 w-6 text-muted-foreground" />}</span>
          <div><Button variant="secondary" size="sm" onClick={() => logoRef.current?.click()}><Upload className="h-4 w-4" /> {t("bset_company_logo")}</Button><p className="mt-1 text-xs text-muted-foreground">{t("bset_logo_hint")}</p></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("bset_company_name")}><Input value={v.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label={t("ov_industry")}><Input value={v.industry} onChange={(e) => set("industry", e.target.value)} /></Field>
          <Field label={t("country")}><Input value={v.country} onChange={(e) => set("country", e.target.value)} /></Field>
          <Field label={t("bset_city")}><Input value={v.city} onChange={(e) => set("city", e.target.value)} /></Field>
          <Field label={t("bset_currency")}><div className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">{company.currency}</div></Field>
          <Field label={t("ov_users")}>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">
              <span>{company.users} {t("bset_users_from_plan")}</span>
              <button onClick={() => navigate("/billing/plan")} className="shrink-0 text-xs text-primary hover:underline">{t("bset_change_in_plan")}</button>
            </div>
          </Field>
        </div>
      </CardContent></Card>

      {/* Legal & tax */}
      <Card><CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[16px] font-bold"><FileText className="h-5 w-5 text-primary" /> {t("bset_legal_tax")}</h2>
          <Button size="sm" disabled={!dirty(["legal_name", "vat", "cr", "address"])} onClick={() => save(["legal_name", "vat", "cr", "address"])}>{t("save")}</Button>
        </div>
        <p className="text-xs text-muted-foreground">{t("bset_legal_helper")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("bset_legal_name")}><Input value={v.legal_name} onChange={(e) => set("legal_name", e.target.value)} /></Field>
          <Field label={t("bset_vat")}><Input value={v.vat} onChange={(e) => set("vat", e.target.value)} /></Field>
          <Field label={t("bset_cr")}><Input value={v.cr} onChange={(e) => set("cr", e.target.value)} /></Field>
          <Field label={t("bset_address")}><Input value={v.address} onChange={(e) => set("address", e.target.value)} /></Field>
        </div>
      </CardContent></Card>

      {/* Invoice recipients */}
      <RecipientsCard recipients={data.invoice_recipients} />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}

function RecipientsCard({ recipients }: { recipients: string[] }) {
  const { t } = useApp();
  const [val, setVal] = useState("");
  const add = async () => { const e = val.trim(); if (e && /\S+@\S+\.\S+/.test(e)) { await api.bs_add_recipient(e); setVal(""); } };
  return (
    <Card><CardContent className="space-y-3 p-5">
      <h2 className="flex items-center gap-2 text-[16px] font-bold"><Mail className="h-5 w-5 text-primary" /> {t("bset_recipients")}</h2>
      <p className="text-xs text-muted-foreground">{t("bset_recipients_req")}</p>
      <div className="space-y-2">
        {recipients.map((e) => (
          <div key={e} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
            <span className="truncate">{e}</span>
            <Button variant="ghost" size="icon-sm" className="!rounded-lg" aria-label={t("remove")} disabled={recipients.length <= 1} onClick={async () => { await api.bs_remove_recipient(e); }}><X className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Input value={val} onChange={(e) => setVal(e.target.value)} type="email" placeholder={t("bset_recipient_ph")} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} className="max-w-sm" />
        <Button variant="secondary" size="sm" onClick={add}><Plus className="h-4 w-4" /> {t("bset_add_recipient")}</Button>
      </div>
    </CardContent></Card>
  );
}
