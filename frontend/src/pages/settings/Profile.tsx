import { useRef, useState } from "react";
import { Card, CardContent, Button, Input, Label, Pill, Avatar, AvatarFallback } from "@solvfast/ui";
import { Upload, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { SearchSelect } from "@/components/onboarding/parts";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useApi } from "@/hooks/useApi";
import { initials } from "@/lib/utils";
import { allCountries, countryByCode } from "@/lib/onboarding/geo";
import * as api from "@/services/api";
import type { ProfileSettings } from "@/data/types";

function Flag({ code }: { code?: string }) {
  if (!code) return null;
  return <span className={`fi fi-${code.toLowerCase()}`} style={{ width: "1.33em", height: "1em", backgroundSize: "cover", borderRadius: 2 }} />;
}
async function readImage(file: File): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(file); });
}

/** Settings → Profile (P1 §3.1) — read-only identity + editable name/mobile + language/theme. */
export default function Profile() {
  const { t, language, setLanguage, theme, setTheme } = useApp();
  const { user } = useAuth();
  const p = useApi(["get_settings"], api.get_settings).data?.profile;
  const [vals, setVals] = useState<ProfileSettings | null>(null);
  const [lang, setLang] = useState<"en" | "ar">(language);
  const [th, setTh] = useState<"light" | "dark" | "system">(theme);
  const photoRef = useRef<HTMLInputElement>(null);
  if (!p || !user) return null;
  const v = vals ?? p;
  const set = (k: keyof ProfileSettings, val: string) => setVals({ ...v, [k]: val });
  const countries = allCountries().map((c) => ({ value: c.code, label: `${c.name} ${c.dial}`, keywords: c.dial }));

  const detailsDirty = v.first_name !== p.first_name || v.last_name !== p.last_name || v.mobile !== p.mobile || v.mobile_cc !== p.mobile_cc;
  const prefsDirty = lang !== language || th !== theme;
  const saveDetails = async () => { await api.set_profile({ first_name: v.first_name, last_name: v.last_name, mobile: v.mobile, mobile_cc: v.mobile_cc }); setVals(null); toast.success(t("saved_toast")); };
  const savePrefs = async () => {
    setLanguage(lang);
    const resolved: "light" | "dark" = th === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : th;
    setTheme(resolved);
    await api.set_profile({ language: lang, theme: th });
    toast.success(t("saved_toast"));
  };
  const pickPhoto = async (f?: File) => { if (f) { await api.set_profile({ photo: await readImage(f) }); toast.success(t("saved_toast")); } };
  const roleLabel = user.role === "owner" ? t("set_role_admin") : t("set_role_member");

  return (
    <div className="w-full p-4 md:p-6 space-y-5">
      <PageHeader title={t("set_profile")} />

      {/* Read-only identity */}
      <Card><CardContent className="flex flex-wrap items-center gap-4 p-5">
        <input ref={photoRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => pickPhoto(e.target.files?.[0])} />
        <Avatar className="h-[72px] w-[72px]">{p.photo ? <img src={p.photo} alt="" className="h-full w-full rounded-full object-cover" /> : <AvatarFallback className="text-xl">{initials(user.name)}</AvatarFallback>}</Avatar>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-bold">{user.name}</div>
          <div className="text-sm text-muted-foreground">{user.email}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Pill className="bg-primary/15 text-primary">{roleLabel}</Pill>
            <Pill className="bg-muted text-muted-foreground">{p.job_title}</Pill>
            <Pill className="bg-muted text-muted-foreground">{p.department}</Pill>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">{t("set_from_org")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => photoRef.current?.click()}><Upload className="h-4 w-4" /> {t("set_change_photo")}</Button>
          {p.photo && <Button variant="secondary" size="sm" className="!text-destructive" onClick={() => api.set_profile({ photo: undefined })}><Trash2 className="h-4 w-4" /> {t("remove")}</Button>}
        </div>
      </CardContent></Card>

      {/* Details */}
      <Card><CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold">{t("set_details")}</h2>
          <Button size="sm" disabled={!detailsDirty} onClick={saveDetails}>{t("save")}</Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>{t("set_first_name")}</Label><Input value={v.first_name} onChange={(e) => set("first_name", e.target.value)} /></div>
          <div className="space-y-1.5"><Label>{t("set_last_name")}</Label><Input value={v.last_name} onChange={(e) => set("last_name", e.target.value)} /></div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>{t("set_mobile")}</Label>
            <div className="flex gap-2">
              <div className="w-32 shrink-0"><SearchSelect value={v.mobile_cc} onChange={(c) => set("mobile_cc", c)} options={countries} placeholder="+" renderValue={(c) => <span className="flex items-center gap-1.5"><Flag code={c} /> {countryByCode(c)?.dial}</span>} renderOption={(o) => <span className="flex items-center gap-1.5"><Flag code={o.value} /> {countryByCode(o.value)?.name} {countryByCode(o.value)?.dial}</span>} /></div>
              <Input value={v.mobile} onChange={(e) => set("mobile", e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="max-w-xs" />
            </div>
          </div>
        </div>
      </CardContent></Card>

      {/* Preferences */}
      <Card><CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold">{t("set_preferences")}</h2>
          <Button size="sm" disabled={!prefsDirty} onClick={savePrefs}>{t("save")}</Button>
        </div>
        <div className="space-y-1.5">
          <Label>{t("set_language")}</Label>
          <Segmented value={lang} onChange={(x) => setLang(x as "en" | "ar")} options={[["en", "English"], ["ar", "العربية"]]} />
        </div>
        <div className="space-y-1.5">
          <Label>{t("set_theme")}</Label>
          <Segmented value={th} onChange={(x) => setTh(x as "light" | "dark" | "system")} options={[["light", t("set_theme_light")], ["dark", t("set_theme_dark")], ["system", t("set_theme_system")]]} />
        </div>
      </CardContent></Card>
    </div>
  );
}

function Segmented({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="inline-flex rounded-lg border border-border p-0.5">
      {options.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)} className={`rounded-md px-3 py-1.5 text-sm ${value === v ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:text-foreground"}`}>{l}</button>
      ))}
    </div>
  );
}
