import { useParams, useNavigate, Link } from "react-router-dom";
import { Button, Pill } from "@solvfast/ui";
import { LifeBuoy, PenLine, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { StatusChip } from "@/components/StatusChip";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { projectState, PROJECT_TABS, type ProjectTab } from "@/lib/project";
import { appLocation } from "@/lib/appLocation";
import { openDest } from "@/lib/deliverable";
import { VersionsTab } from "@/pages/projects/tabs/VersionsTab";
import { SettingsTab } from "@/pages/projects/tabs/SettingsTab";
import { isLive } from "@/lib/project";

export default function ProjectPage({ tab }: { tab: ProjectTab }) {
  const { appId = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();
  const app = useApi(["get_app", appId], () => api.get_app(appId)).data?.app;
  const config = useApi(["get_bootstrap"], api.get_bootstrap).data?.config;
  const domain = useApi(["get_project_settings", appId], () => api.get_project_settings(appId)).data?.settings?.domain;

  if (!app || !config) return <div className="p-4 md:p-6"><PageHeader title={t("my_projects")} backTo="/projects" /></div>;

  const state = projectState(app);
  const typeDef = config.cases.find((c) => c.key === app.case_key);
  const base = `/projects/${appId}`;
  const live = isLive(state);
  const loc8 = appLocation(app.case_key, appId.replace(/^app-/, ""), domain);

  return (
    <div className="p-4 md:p-6 space-y-5">
      <PageHeader
        title={loc(app.name, language)}
        backTo="/projects"
        meta={
          <div className="flex flex-wrap items-center gap-2">
            {typeDef && <Pill className="border border-primary/40 text-primary">{loc(typeDef.name, language)}</Pill>}
            <StatusChip lifecycle="project_state" value={state} />
          </div>
        }
        actions={
          <div className="flex gap-2">
            <Button onClick={() => navigate(`/build/${appId}`)}><PenLine className="h-4 w-4" /> {t("proj_open_builder")}</Button>
            {live && loc8 && <Button variant="secondary" onClick={() => openDest(loc8.openTarget, appId)}><ExternalLink className="h-4 w-4" /> {t("dv_open")}</Button>}
            <Button variant="secondary" onClick={() => navigate(`/help/requests/new?category=expert&type=help_project&project=${appId}&version=${app.version}`)}><LifeBuoy className="h-4 w-4" /> {t("ask_expert")}</Button>
          </div>
        }
      />

      {/* Tab nav — Settings (default) · Versions (B9 §4) */}
      <nav className="flex flex-wrap gap-1 border-b border-border">
        {PROJECT_TABS.map((tk) => {
          const to = tk === "settings" ? base : `${base}/${tk}`;
          const active = tk === tab;
          return (
            <Link key={tk} to={to}
              className={`-mb-px border-b-2 px-3 py-2 text-sm ${active ? "border-primary font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
              {t(`proj_tab_${tk}`)}
            </Link>
          );
        })}
      </nav>

      {tab === "versions" ? <VersionsTab appId={appId} /> : <SettingsTab appId={appId} />}
    </div>
  );
}
