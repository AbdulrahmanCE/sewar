import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Card, CardContent, Button, Input, Textarea, Label, Switch,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@solvfast/ui";
import { Upload, Trash2, ExternalLink, Search } from "lucide-react";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import { toast } from "sonner";
import { ProjectDomain } from "@/components/site/ProjectDomain";
import { MultiSelect } from "@/components/forms/MultiSelect";
import { FontSearch } from "@/components/build/FontSearch";
import { PublishResult } from "@/components/build/PublishResult";
import { projectState, isLive } from "@/lib/project";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import type { SewarApp, ProjectSettings, Loc } from "@/data/types";

const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
import { SYSTEM_BASE } from "@/lib/base";

export function SettingsTab({ appId }: { appId: string }) {
  const { t } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const app = useApi(["get_app", appId], () => api.get_app(appId)).data?.app;
  const settings = useApi(["get_project_settings", appId], () => api.get_project_settings(appId)).data?.settings;
  const config = useConfig();
  const [section, setSection] = useState(params.get("section") || "general");
  if (!app || !settings || !config) return null;

  const kind = app.case_key ?? "business_app";
  const isBusiness = kind === "business_app" || kind === "legacy_app";
  const isMobile = kind === "client_mobile";
  const isWebPortal = kind === "website" || kind === "client_portal";
  const showColour = true;  // Identity colours apply to every type (B8 §5)
  const published = isLive(projectState(app));
  // B9 §4.1 — the first section is the type's own result panel (+ domain for web/portal). The separate Domain
  // section is removed. Its label names the type.
  const resultLabel = isWebPortal ? (kind === "website" ? t("tab_website") : t("tab_portal")) : isMobile ? t("tab_app_builds") : t("tab_in_workspace");

  const sections = [
    { key: "result", label: resultLabel },
    { key: "general", label: t("tab_general") },
    { key: "identity", label: t("tab_identity") },
    { key: "languages", label: t("tab_languages") },
    ...(kind !== "website" ? [{ key: "access", label: t("tab_access") }] : []),
    { key: "integrations", label: t("tab_integrations") },
  ];
  const active = sections.some((s) => s.key === section) ? section : "result";

  return (
    <div className="grid gap-5 lg:grid-cols-[200px_1fr]">
      <nav className="space-y-1">
        {sections.map((s) => (
          <button key={s.key} onClick={() => setSection(s.key)}
            className={`block w-full rounded-lg px-3 py-2 text-start text-sm ${active === s.key ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
            {s.label}
          </button>
        ))}
      </nav>

      <div>
        {active === "result" && (
          <Card><CardContent className="space-y-4 p-5">
            <SectionHead title={resultLabel} desc={t("set_result_desc")} />
            {published ? (
              <>
                <PublishResult appId={appId} />
                {isWebPortal && <div className="border-t border-border pt-4"><SectionHead title={t("tab_domain")} desc={t("set_domain_desc")} /><div className="mt-3"><ProjectDomain appId={appId} /></div></div>}
              </>
            ) : (
              <div className="rounded-lg border border-dashed border-border p-6 text-center">
                <p className="text-sm text-muted-foreground">{t("proj_available_after")}</p>
                <Button size="sm" className="mt-3" onClick={() => navigate(`/build/${appId}`)}>{t("proj_open_builder")}</Button>
              </div>
            )}
          </CardContent></Card>
        )}
        {active === "general" && <GeneralSection appId={appId} app={app} settings={settings} />}
        {active === "identity" && <IdentitySection appId={appId} settings={settings} showColour={showColour} hasMobile={isMobile} />}
        {active === "access" && (isBusiness ? <AccessSection appId={appId} settings={settings} /> : <SignInSection appId={appId} settings={settings} />)}
        {active === "languages" && <LanguagesSection appId={appId} settings={settings} />}
        {active === "integrations" && <IntegrationsSection appId={appId} settings={settings} />}
      </div>
    </div>
  );
}

function SaveBar({ dirty, onSave }: { dirty: boolean; onSave: () => void }) {
  const { t } = useApp();
  return <div className="border-t border-border pt-3"><Button size="sm" disabled={!dirty} onClick={onSave}>{t("save")}</Button></div>;
}
/** A section title with the required one-line description under it (B8 §5). */
function SectionHead({ title, desc }: { title: string; desc: string }) {
  return <div><h2 className="text-lg font-semibold">{title}</h2><p className="mt-0.5 text-sm text-muted-foreground">{desc}</p></div>;
}
function Field({ label, hint, children, labelExtra }: { label: string; hint?: string; children: React.ReactNode; labelExtra?: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2"><Label>{label}</Label>{labelExtra}</div>
      {children}{hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
function ManageLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <a href={`${SYSTEM_BASE}${to}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
      {children} <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}
async function save(appId: string, patch: Partial<ProjectSettings>) { await api.save_project_settings(appId, patch); }
function useSaved(t: (k: string) => string) { return () => toast.success(t("saved_toast")); }

/* ---------- General ---------- */
function GeneralSection({ appId, app, settings }: { appId: string; app: SewarApp; settings: ProjectSettings }) {
  const { t, language } = useApp();
  const done = useSaved(t);
  const [name, setName] = useState(loc(app.name, language));
  const [desc, setDesc] = useState(settings.description);
  // Senaiy description generator: idle → prompt → loading → draft. Never auto-fills.
  const [gen, setGen] = useState<"idle" | "prompt" | "loading" | "draft">("idle");
  const [prompt, setPrompt] = useState("");
  const [draft, setDraft] = useState<Loc | null>(null);

  const baseName = loc(app.name, language);
  const dirty = name.trim() !== baseName || !eq(desc, settings.description);

  const runGenerate = async () => {
    setGen("loading");
    const r = await api.generate_description(appId, prompt);
    setDraft(r.draft); setGen("draft");
  };
  const onSave = async () => {
    if (name.trim() && name.trim() !== baseName) await api.rename_app(appId, name.trim());
    await save(appId, { description: desc });
    done();
  };

  return (
    <Card><CardContent className="space-y-4 p-5">
      <SectionHead title={t("tab_general")} desc={t("set_general_desc")} />
      <Field label={t("set_name")}>
        <Input value={name} onChange={(e) => setName(e.target.value)} className="max-w-sm" />
      </Field>

      <Field label={t("set_description")} labelExtra={
        gen === "idle" ? (
          <Button variant="text" size="sm" className="h-auto gap-1.5 px-0" onClick={() => { setGen("prompt"); setPrompt(""); }}>
            <SenaiyMark className="h-4 w-4" />
            <span className="bg-gradient-to-r from-[#FE4E18] to-[#512195] bg-clip-text font-medium text-transparent">{t("set_generate")}</span>
          </Button>
        ) : null
      }>
        <Textarea value={loc(desc, language)} onChange={(e) => setDesc({ ...desc, [language]: e.target.value })} rows={3} />
      </Field>

      {gen === "prompt" && (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <Input autoFocus value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t("set_generate_ph")} onKeyDown={(e) => { if (e.key === "Enter" && prompt.trim()) runGenerate(); }} />
          <div className="flex items-center gap-2">
            <Button size="sm" disabled={!prompt.trim()} onClick={runGenerate}><SenaiyMark className="h-4 w-4" monochrome /> {t("set_generate_btn")}</Button>
            <Button size="sm" variant="text" onClick={() => setGen("idle")}>{t("cancel")}</Button>
          </div>
        </div>
      )}
      {gen === "loading" && (
        <div className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm text-muted-foreground">
          <SenaiyMark className="h-4 w-4 animate-pulse" /> {t("set_generating")}
        </div>
      )}
      {gen === "draft" && draft && (
        <div className="space-y-3 rounded-lg border border-border p-3">
          <p className="text-sm">{loc(draft, language)}</p>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => { setDesc(draft); setGen("idle"); }}>{t("set_use_this")}</Button>
            <Button size="sm" variant="secondary" onClick={runGenerate}>{t("set_try_again")}</Button>
            <Button size="sm" variant="text" onClick={() => setGen("idle")}>{t("set_discard")}</Button>
          </div>
        </div>
      )}

      <SaveBar dirty={dirty} onSave={onSave} />
    </CardContent></Card>
  );
}

/* ---------- Identity ---------- */
async function readImage(file: File, max = 256): Promise<string> {
  const dataUrl = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(file); });
  if (file.type === "image/svg+xml") return dataUrl;
  const img = await new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = dataUrl; });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale) || 1, h = Math.round(img.height * scale) || 1;
  const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d")!.drawImage(img, 0, 0, w, h);
  return c.toDataURL(file.type === "image/jpeg" ? "image/jpeg" : "image/png");
}
function IdentitySection({ appId, settings, showColour, hasMobile }: { appId: string; settings: ProjectSettings; showColour: boolean; hasMobile: boolean }) {
  const { t } = useApp();
  const done = useSaved(t);
  const [identity, setIdentity] = useState(settings.identity);
  const [ds, setDs] = useState(settings.design_system ?? "");
  const logoRef = useRef<HTMLInputElement>(null);
  const iconRef = useRef<HTMLInputElement>(null);
  const splashRef = useRef<HTMLInputElement>(null);
  const dsRef = useRef<HTMLInputElement>(null);
  const dirty = !eq(identity, settings.identity) || ds !== (settings.design_system ?? "");

  const pick = async (file: File | undefined, key: "logo" | "app_icon" | "splash") => {
    if (!file) return;
    if (!["image/png", "image/svg+xml", "image/jpeg"].includes(file.type)) return toast.error(t("set_logo_badtype"));
    if (file.size > 2 * 1024 * 1024) return toast.error(t("set_logo_toobig"));
    const data = await readImage(file, 256);
    setIdentity((p) => ({ ...p, [key]: data }));
  };
  const setBrand = (v: string) => setIdentity((p) => { const c = [...p.colors] as [string, string, string]; c[0] = v; return { ...p, colors: c }; });

  return (
    <Card><CardContent className="space-y-5 p-5">
      <SectionHead title={t("tab_identity")} desc={t("set_identity_desc")} />

      <Field label={t("set_logo")} hint={t("set_logo_hint")}>
        <input ref={logoRef} type="file" accept="image/png,image/svg+xml,image/jpeg" className="hidden" onChange={(e) => pick(e.target.files?.[0], "logo")} />
        <div className="flex items-center gap-3">
          <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted">
            {identity.logo ? <img src={identity.logo} alt={t("set_logo")} className="h-full w-full object-contain" /> : <Upload className="h-5 w-5 text-muted-foreground" />}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" type="button" onClick={() => logoRef.current?.click()}><Upload className="h-4 w-4" /> {identity.logo ? t("set_replace") : t("set_logo")}</Button>
            {identity.logo && <Button size="sm" variant="secondary" className="!text-destructive" type="button" onClick={() => setIdentity((p) => ({ ...p, logo: undefined }))}><Trash2 className="h-4 w-4" /> {t("set_remove")}</Button>}
          </div>
        </div>
      </Field>

      {showColour && (
        <Field label={t("set_brand_colour")}>
          <div className="flex items-center gap-2">
            <input type="color" aria-label={t("set_brand_colour")} value={identity.colors[0]} onChange={(e) => setBrand(e.target.value)} className="h-9 w-10 cursor-pointer rounded-lg border border-border bg-transparent" />
            <Input value={identity.colors[0]} onChange={(e) => setBrand(e.target.value)} className="w-28 font-mono text-xs" />
          </div>
        </Field>
      )}

      {hasMobile && (
        <Field label={t("set_app_icon")} hint={t("set_app_icon_hint")}>
          <input ref={iconRef} type="file" accept="image/png,image/svg+xml,image/jpeg" className="hidden" onChange={(e) => pick(e.target.files?.[0], "app_icon")} />
          <div className="flex items-center gap-3">
            <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-muted">
              {identity.app_icon ? <img src={identity.app_icon} alt={t("set_app_icon")} className="h-full w-full object-cover" /> : <Upload className="h-5 w-5 text-muted-foreground" />}
            </span>
            <Button size="sm" variant="secondary" type="button" onClick={() => iconRef.current?.click()}><Upload className="h-4 w-4" /> {identity.app_icon ? t("set_replace") : t("set_app_icon")}</Button>
          </div>
        </Field>
      )}

      {hasMobile && (
        <Field label={t("set_splash")} hint={t("set_splash_hint")}>
          <input ref={splashRef} type="file" accept="image/png,image/svg+xml,image/jpeg" className="hidden" onChange={(e) => pick(e.target.files?.[0], "splash")} />
          <div className="flex items-center gap-3">
            <span className="grid h-16 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted">
              {identity.splash ? <img src={identity.splash} alt={t("set_splash")} className="h-full w-full object-cover" /> : <Upload className="h-5 w-5 text-muted-foreground" />}
            </span>
            <Button size="sm" variant="secondary" type="button" onClick={() => splashRef.current?.click()}><Upload className="h-4 w-4" /> {identity.splash ? t("set_replace") : t("set_splash")}</Button>
          </div>
        </Field>
      )}

      <Field label={t("np_font")}>
        <div className="max-w-xs"><FontSearch value={identity.font ?? "Alexandria"} onChange={(v) => setIdentity((p) => ({ ...p, font: v }))} /></div>
      </Field>

      <Field label={t("np_design_system")}>
        <input ref={dsRef} type="file" accept=".pdf,.zip" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setDs(f.name); }} />
        <div className="flex flex-wrap items-center gap-2"><Button variant="secondary" size="sm" type="button" onClick={() => dsRef.current?.click()}><Upload className="h-4 w-4" /> {ds && !ds.startsWith("http") ? ds : t("np_upload_file")}</Button></div>
        <Input value={ds.startsWith("http") ? ds : ""} onChange={(e) => setDs(e.target.value)} placeholder={t("np_ds_any_link")} className="mt-1.5" />
      </Field>

      <SaveBar dirty={dirty} onSave={async () => { await save(appId, { identity, design_system: ds || undefined }); done(); }} />
    </CardContent></Card>
  );
}

/* ---------- Access · who can sign in (Portal / Mobile) ---------- */
function SignInSection({ appId, settings }: { appId: string; settings: ProjectSettings }) {
  const { t, language } = useApp();
  const done = useSaved(t);
  const OPTIONS = [
    { value: "customers", label: language === "ar" ? "العملاء" : "Customers" },
    { value: "partners", label: language === "ar" ? "الشركاء" : "Partners" },
    { value: "team", label: language === "ar" ? "فريقك" : "Your team" },
  ];
  const [who, setWho] = useState<string[]>(settings.open_roles ?? ["customers"]);
  const dirty = !eq(who, settings.open_roles ?? ["customers"]);
  return (
    <Card><CardContent className="space-y-4 p-5">
      <SectionHead title={t("tab_access")} desc={t("set_signin_desc")} />
      <Field label={t("set_who_can_signin")}>
        <MultiSelect options={OPTIONS} value={who} onChange={setWho} placeholder={t("set_who_can_signin")} searchPlaceholder={t("set_roles_search")} emptyText={t("set_no_match")} />
      </Field>
      <SaveBar dirty={dirty} onSave={async () => { await save(appId, { open_roles: who }); done(); }} />
    </CardContent></Card>
  );
}

/* ---------- Access (Business/Legacy) ---------- */
function AccessSection({ appId, settings }: { appId: string; settings: ProjectSettings }) {
  const { t, language } = useApp();
  const config = useConfig();
  const done = useSaved(t);
  const [roles, setRoles] = useState<string[]>(settings.open_roles ?? []);
  const dirty = !eq(roles, settings.open_roles ?? []);
  if (!config) return null;

  const options = config.sayr_studio_roles.map((r) => ({ value: r.key, label: loc(r.name, language) }));

  return (
    <Card><CardContent className="space-y-4 p-5">
      <SectionHead title={t("tab_access")} desc={t("set_access_desc")} />
      <Field label={t("set_who_can_open")} hint={t("set_who_can_open_hint")}>
        <MultiSelect options={options} value={roles} onChange={setRoles}
          placeholder={t("set_roles_ph")} searchPlaceholder={t("set_roles_search")} emptyText={t("set_no_match")} />
      </Field>
      <ManageLink to="/system/apps/sayr-studio/user-permissions">{t("set_manage_roles")}</ManageLink>
      <SaveBar dirty={dirty} onSave={async () => { await save(appId, { open_roles: roles }); done(); }} />
    </CardContent></Card>
  );
}

/* ---------- Languages (Web/Portal/Mobile) ---------- */
function LanguagesSection({ appId, settings }: { appId: string; settings: ProjectSettings }) {
  const { t, language } = useApp();
  const config = useConfig();
  const done = useSaved(t);
  const [langs, setLangs] = useState<string[]>(settings.languages);
  const [def, setDef] = useState(settings.default_language);
  const dirty = !eq(langs, settings.languages) || def !== settings.default_language;
  if (!config) return null;

  const options = config.platform_languages.map((l) => ({ value: l.code, label: loc(l.name, language) }));
  const onChange = (next: string[]) => { setLangs(next); if (!next.includes(def) && next.length) setDef(next[0]); };

  return (
    <Card><CardContent className="space-y-4 p-5">
      <SectionHead title={t("tab_languages")} desc={t("set_languages_desc")} />
      <Field label={t("set_languages")} hint={t("set_lang_hint")}>
        <MultiSelect options={options} value={langs} onChange={onChange}
          placeholder={t("set_lang_ph")} searchPlaceholder={t("set_lang_search")} emptyText={t("set_no_match")} />
      </Field>
      <Field label={t("set_default_lang")}>
        <Select value={def} onValueChange={setDef}>
          <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {langs.map((c) => <SelectItem key={c} value={c}>{loc(config.platform_languages.find((l) => l.code === c)?.name ?? { ar: c, en: c }, language)}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <SaveBar dirty={dirty} onSave={async () => { await save(appId, { languages: langs, default_language: def }); done(); }} />
    </CardContent></Card>
  );
}

/* ---------- Integrations (connected only) ---------- */
function IntegrationsSection({ appId, settings }: { appId: string; settings: ProjectSettings }) {
  const { t, language } = useApp();
  const config = useConfig();
  const done = useSaved(t);
  const [uses, setUses] = useState<Record<string, boolean>>(Object.fromEntries(settings.integrations.map((i) => [i.key, i.use])));
  const [q, setQ] = useState("");
  if (!config) return null;

  const connected = config.integrations_catalogue.filter((it) => it.status === "connected");
  const showSearch = connected.length > 8;
  const list = connected.filter((it) => loc(it.name, language).toLowerCase().includes(q.toLowerCase()));
  const baseUses = Object.fromEntries(settings.integrations.map((i) => [i.key, i.use]));
  const dirty = !eq(uses, baseUses);

  return (
    <Card><CardContent className="space-y-4 p-5">
      <div className="flex items-start justify-between gap-2">
        <SectionHead title={t("tab_integrations")} desc={t("set_integrations_desc")} />
        <ManageLink to="/system/apps/sayr-studio/integrations">{t("set_manage_integrations")}</ManageLink>
      </div>

      {showSearch && (
        <div className="relative max-w-sm">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("set_search_integrations")} className="ps-9" />
        </div>
      )}

      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("set_no_integrations")}</p>
      ) : (
        <div className="space-y-2">
          {list.map((it) => {
            const catName = loc(config.integration_categories.find((c) => c.key === it.category)?.name ?? { ar: it.category, en: it.category }, language);
            return (
              <div key={it.key} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-muted font-semibold text-muted-foreground">{loc(it.name, language).charAt(0)}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{loc(it.name, language)}</div>
                  <div className="text-xs text-muted-foreground">{catName}</div>
                </div>
                <label className="flex items-center gap-2 text-sm"><Switch checked={!!uses[it.key]} onCheckedChange={(v) => setUses((u) => ({ ...u, [it.key]: v }))} /> {t("set_use_in_project")}</label>
              </div>
            );
          })}
        </div>
      )}

      <SaveBar dirty={dirty} onSave={async () => { await save(appId, { integrations: Object.entries(uses).map(([key, use]) => ({ key, use })) }); done(); }} />
    </CardContent></Card>
  );
}
