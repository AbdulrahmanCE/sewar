import { useState } from "react";
import { Card, CardContent, Button, Switch, Progress, ListView, Pill } from "@solvfast/ui";
import { PageHeader } from "@/components/layouts/PageHeader";
import { HardDriveDownload, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";

/**
 * EXEMPLAR PAGE — the pattern the fan-out agents copy: PageHeader → useApi(store readers) → service mutations
 * (which invalidate) → timed polling (refetchMs) while something is in progress → ListView table → t()/loc for
 * every string → start/end + tokens, works in both languages + themes.
 */
export default function ServerBackups() {
  const { t, language } = useApp();
  const [includeFiles, setIncludeFiles] = useState(true);

  const server = useApi(["get_server"], api.get_server).data?.server;
  // Poll every 1s while a backup is in progress so the "In progress…" row flips to done after ~3s.
  const backupsRes = useApi(["get_backups"], api.get_backups, 1000).data;
  const backups = backupsRes?.backups ?? [];
  const manualLeft = backupsRes?.manual_left_today ?? 0;
  const anyInProgress = backups.some((b) => b.in_progress);

  async function onBackup() {
    await api.backup_now();
    toast.success(t("backup_added"));
  }

  const rows = backups.map((b) => ({
    id: b.id,
    datetime: b.datetime,
    size: b.size,
    kind: b.in_progress ? t("in_progress") : b.kind === "automatic" ? t("automatic") : t("manual"),
    _in: b.in_progress,
  }));

  return (
    <div className="p-4 md:p-6 space-y-6">
      <PageHeader title={t("server_backups")} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Server */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <h2 className="text-lg font-semibold">{t("server")}</h2>
            {server && (
              <dl className="space-y-3 text-sm">
                <Row k={t("name")} v={<span className="font-mono">{server.name}</span>} />
                <Row k={t("specs")} v={server.specs} />
                <Row k={t("country")} v={loc(server.country, language)} />
                <div>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{t("storage")}</span>
                    <span>{server.storage_used} GB / {server.storage_total} GB</span>
                  </div>
                  <Progress value={(server.storage_used / server.storage_total) * 100} />
                </div>
              </dl>
            )}
          </CardContent>
        </Card>

        {/* Backups */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <h2 className="text-lg font-semibold">{t("backups")}</h2>
            <p className="text-sm text-muted-foreground">{t("backups_auto_note")}</p>
            <div className="flex flex-wrap items-center gap-3">
              {manualLeft > 0 ? (
                <Button onClick={onBackup} disabled={anyInProgress}>
                  <HardDriveDownload className="h-4 w-4" /> {t("back_up_now")}
                </Button>
              ) : (
                <span className="text-sm text-muted-foreground">{t("no_manual_left")}</span>
              )}
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={includeFiles} onCheckedChange={setIncludeFiles} /> {t("include_files")}
              </label>
              {manualLeft > 0 && <Pill className="bg-muted text-muted-foreground">{manualLeft} {t("manual_left")}</Pill>}
              <Button variant="secondary" size="sm" onClick={() => api.get_backups()}>
                <RefreshCw className="h-4 w-4" /> {t("refresh")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ListView
        rows={rows}
        rowKey={(r) => r.id}
        storage={null}
        columns={[
          { key: "datetime", label: { ar: "التاريخ والوقت", en: "Date and time" } },
          { key: "size", label: { ar: "الحجم", en: "Size" } },
          { key: "kind", label: { ar: "النوع", en: "Type" } },
        ]}
      />
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="text-end font-medium">{v}</dd>
    </div>
  );
}
