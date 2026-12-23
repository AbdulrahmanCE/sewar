import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Pill } from "@solvfast/ui";
import { ChevronRight, ExternalLink, Copy, Download, QrCode, Smartphone, Apple, LifeBuoy, Globe, Link2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { openDest } from "@/lib/deliverable";
import { appLocation } from "@/lib/appLocation";

export function OverviewTab({ appId }: { appId: string }) {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const app = useApi(["get_app", appId], () => api.get_app(appId)).data?.app;
  const doc = useApi(["get_project_doc", appId], () => api.get_project_doc(appId)).data?.doc;
  const settings = useApi(["get_project_settings", appId], () => api.get_project_settings(appId)).data?.settings;
  const domain = settings?.domain;
  const cases = useApi(["list_cases"], api.list_cases).data?.cases ?? [];
  const versions = useApi(["list_versions", appId], () => api.list_versions(appId)).data?.versions ?? [];
  if (!app) return null;

  const kind = app.case_key ?? "business_app";
  const slug = appId.replace(/^app-/, "");
  const published = !!app.delivered_version && app.delivered_version > 0;
  const loc8 = appLocation(kind, slug, domain);
  const copy = (v: string) => { navigator.clipboard?.writeText(v); toast.success(t("copied")); };
  // Recent-activity → Versions with that version highlighted.
  const versionLink = (n: number) => { const v = versions.find((x) => x.number === n); return `/projects/${appId}/versions${v ? `?v=${v.id}` : ""}`; };

  const typeName = loc(cases.find((c) => c.key === kind)?.name ?? { ar: "", en: "" }, language);
  const createdBy = (app as { created_by?: string }).created_by ?? "Zeina Mohamed";
  const createdDate = app.last_published_at ?? app.delivered_at ?? "";

  return (
    <div className="space-y-5">
      {/* About (B8 §4) */}
      <Card><CardContent className="space-y-2 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t("proj_about")}</h2>
          <button onClick={() => navigate(`/projects/${appId}/settings?section=general`)} className="text-sm text-primary hover:underline">{t("bset_edit")}</button>
        </div>
        <p className="text-sm">{settings && loc(settings.description, language).trim() ? loc(settings.description, language) : <span className="text-muted-foreground">{t("proj_no_description")}</span>}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>{typeName}</span>{createdBy && <><span>·</span><span>{fill(t("proj_created_by"), { by: createdBy })}</span></>}{createdDate && <><span>·</span><span>{createdDate}</span></>}
        </div>
      </CardContent></Card>

      {/* Where it lives — published only */}
      <Card><CardContent className="space-y-3 p-5">
        <h2 className="text-lg font-semibold">{t("proj_where_lives")}</h2>
        {!published ? (
          <p className="text-sm text-muted-foreground">{t("proj_available_after")}</p>
        ) : kind === "client_mobile" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-3 text-sm">
              <div className="mb-2 flex items-center gap-2 font-medium"><Smartphone className="h-4 w-4" /> {t("dv_android")}</div>
              <div className="flex items-center gap-3">
                <span className="grid h-16 w-16 place-items-center rounded-lg border border-border"><QrCode className="h-10 w-10" /></span>
                <Button variant="secondary" size="sm" onClick={() => toast.success(t("dv_downloaded"))}><Download className="h-4 w-4" /> {t("download")}</Button>
              </div>
            </div>
            <div className="space-y-3">
              <div className="rounded-lg border border-border p-3 text-sm">
                <div className="mb-1 flex items-center gap-2 font-medium"><Apple className="h-4 w-4" /> {t("dv_ios")}</div>
                <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-mono text-xs">testflight.apple.com/join/rihlat-{slug}</span><Button variant="secondary" size="sm" onClick={() => copy(`testflight.apple.com/join/rihlat-${slug}`)}><Copy className="h-4 w-4" /> {t("copy")}</Button></div>
              </div>
              <div className="rounded-lg border border-border p-3 text-sm">
                <div className="mb-1 font-medium">{t("dv_publish_stores")}</div>
                <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{t("dv_publish_stores_s")}</span><Button variant="secondary" size="sm" onClick={() => navigate(`/help/requests/new?category=expert&type=help_project&project=${appId}&version=${app.version}`)}><LifeBuoy className="h-4 w-4" /> {t("ask_expert")}</Button></div>
              </div>
            </div>
          </div>
        ) : loc8 ? (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">{t(loc8.kind === "app" ? "proj_in_system" : loc8.kind === "website" ? "proj_your_website" : "proj_customers_signin")}</div>
            <div className="flex flex-wrap items-center gap-2">
              {loc8.kind === "app" ? <Link2 className="h-4 w-4 text-muted-foreground" /> : <Globe className="h-4 w-4 text-muted-foreground" />}
              <span className="min-w-0 flex-1 truncate font-mono text-sm">{loc8.address}</span>
              <Button variant="secondary" size="sm" onClick={() => openDest(loc8.openTarget, appId)}><ExternalLink className="h-4 w-4" /> {t("dv_open")}</Button>
              <Button variant="secondary" size="sm" onClick={() => copy(loc8.address)}><Copy className="h-4 w-4" /> {t("copy")}</Button>
            </div>
            {(loc8.kind === "website" || loc8.kind === "portal") && (
              <Button variant="text" size="sm" className="!text-primary px-0" onClick={() => navigate(`/projects/${appId}/settings?section=domain`)}>{t("proj_use_own_domain")}</Button>
            )}
          </div>
        ) : null}
      </CardContent></Card>

      {/* Main features (from the approved business analysis) */}
      {doc && doc.stories.length > 0 ? (
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-lg font-semibold">{t("proj_main_features")}</h2>
          <div className="space-y-2">
            {doc.stories.map((s) => (
              <div key={s.id} className="flex items-start justify-between gap-3 border-t border-border pt-3 text-sm first:border-0 first:pt-0">
                <div className="min-w-0">
                  <div className="font-medium">{loc(s.feature, language)}</div>
                  <div className="text-muted-foreground">{loc(s.blurb ?? s.story, language)}</div>
                </div>
                <Pill className={s.status === "built" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}>{t(s.status === "built" ? "proj_feat_live" : "proj_feat_not_live")}</Pill>
              </div>
            ))}
          </div>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-lg font-semibold">{t("proj_main_features")}</h2>
          <p className="text-sm text-muted-foreground">{t("proj_features_after_approval")}</p>
          <Button variant="secondary" size="sm" onClick={() => navigate(`/build/${appId}`)}>{t("proj_open_the_builder")}</Button>
        </CardContent></Card>
      )}

      {/* Recent activity */}
      {doc && (doc.history ?? []).length > 0 && (
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-lg font-semibold">{t("proj_recent_activity")}</h2>
          <div className="space-y-2">
            {doc.history.slice().reverse().map((h, i) => (
              <button key={i} onClick={() => navigate(versionLink(h.version))} className="flex w-full items-center justify-between gap-2 border-t border-border pt-2 text-start text-sm hover:text-primary first:border-0 first:pt-0">
                <span className="min-w-0"><span className="text-muted-foreground">{h.date}</span> · {loc(h.asked, language)}</span>
                <span className="flex items-center gap-2 whitespace-nowrap text-muted-foreground">v{h.version} <ChevronRight className="h-4 w-4 rtl:rotate-180" /></span>
              </button>
            ))}
          </div>
        </CardContent></Card>
      )}
    </div>
  );
}
