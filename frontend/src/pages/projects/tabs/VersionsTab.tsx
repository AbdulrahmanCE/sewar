import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, Button, Pill } from "@solvfast/ui";
import { RotateCcw, Eye } from "lucide-react";
import { toast } from "sonner";
import { ConfirmBar } from "@/components/subscription/ConfirmBar";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { SYSTEM_BASE } from "@/lib/base";
import type { Version } from "@/data/types";

export function VersionsTab({ appId }: { appId: string }) {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const highlight = params.get("v");
  const versions = (useApi(["list_versions", appId], () => api.list_versions(appId)).data?.versions ?? []).slice().sort((a, b) => b.number - a.number);
  const unsaved = useApi(["get_builder", appId], () => api.get_builder(appId)).data?.unsaved;
  const [pendingRestore, setPendingRestore] = useState<Version | null>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  useEffect(() => { highlightRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [highlight, versions.length]);

  async function confirmRestore() {
    if (!pendingRestore) return;
    await api.restore_version(appId, pendingRestore.number);
    setPendingRestore(null);
    toast.success(t("restored_toast"));
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t("ver_intro")}</p>

      {/* B9 §4.2 — unpublished-changes banner */}
      {unsaved && versions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning/40 bg-warning/5 p-3 text-sm">
          <span className="text-warning">{t("ver_unpublished")}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate(`/build/${appId}`)}>{t("proj_open_builder")}</Button>
            <Button size="sm" onClick={() => navigate(`/build/${appId}?publish=1`)}>{t("bld_publish")}</Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {versions.map((v) => {
          const isHighlighted = highlight === v.id;
          // "What's new" — Senaiy's change lines; v1 says "First version".
          const lines = v.changes && v.changes.length ? v.changes.map((c) => c.label) : (v.number === 1 ? [] : [v.summary]);
          return (
            <div ref={isHighlighted ? highlightRef : undefined} key={v.id}><Card className={isHighlighted ? "ring-2 ring-primary" : undefined}><CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">v{v.number}</span>
                    {v.is_live && <Pill className="bg-success/15 text-success">{t("live_badge")}</Pill>}
                  </div>
                  <div className="mt-1 text-sm">
                    <div className="text-xs font-medium text-muted-foreground">{t("bld_pub_whats_new")}</div>
                    {lines.length === 0
                      ? <div>{t("ver_first_version")}</div>
                      : <ul className="mt-0.5 space-y-0.5">{lines.map((l, i) => <li key={i} className="flex items-start gap-1.5"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" /> {loc(l, language)}</li>)}</ul>}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{fill(t("ver_saved_by"), { who: v.author, date: v.datetime })}</div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => window.open(`${SYSTEM_BASE}/preview/${appId}`, "_blank")}><Eye className="h-4 w-4" /> {t("ver_preview")}</Button>
                {!v.is_live && <Button variant="secondary" size="sm" onClick={() => setPendingRestore(v)}><RotateCcw className="h-4 w-4" /> {t("restore")}</Button>}
              </div>
            </CardContent></Card></div>
          );
        })}
      </div>

      {pendingRestore && (
        <ConfirmBar message={t("restore_confirm").replace("{n}", String(pendingRestore.number))} onConfirm={confirmRestore} onCancel={() => setPendingRestore(null)} />
      )}
    </div>
  );
}
