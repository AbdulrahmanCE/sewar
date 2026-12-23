import { useState } from "react";
import { Card, CardContent, Button, Pill } from "@solvfast/ui";
import { ArrowUpCircle, ArrowDownCircle, Clock, CalendarDays, Headset, Zap, RefreshCw, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { ChangePackageDialog } from "@/components/support/ChangePackageDialog";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import * as api from "@/services/api";
import { loc, fmtSar } from "@/lib/format";
import { PRIORITIES, PRIORITY_DOT, PRIORITY_EDGE } from "@/lib/support";
import type { Priority } from "@/data/types";

export default function SLA() {
  const { t, language } = useApp();
  const config = useConfig();
  const subRes = useApi(["get_subscription"], api.get_subscription).data;
  const [dialog, setDialog] = useState<"upgrade" | "downgrade" | null>(null);

  if (!config || !subRes) return null;
  const sub = subRes.subscription;
  const pkgs = config.support_packages;
  const curIdx = pkgs.findIndex((p) => p.key === config.current_support_package);
  const current = pkgs[curIdx];
  const higher = pkgs.slice(curIdx + 1);
  const lower = pkgs.slice(0, curIdx);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={t("sla_title")} actions={
        <div className="flex gap-1">
          {higher.length > 0 && <Button variant="ghost" size="sm" className="text-[#11BF9D] hover:text-[#11BF9D] hover:bg-[#11BF9D]/10" onClick={() => setDialog("upgrade")}><ArrowUpCircle className="h-4 w-4" /> {t("sla_upgrade")}</Button>}
          {lower.length > 0 && <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => setDialog("downgrade")}><ArrowDownCircle className="h-4 w-4" /> {t("sla_downgrade")}</Button>}
        </div>
      } />

      {/* Card 1 — current package + operational hours */}
      <div className="space-y-3">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card><CardContent className="space-y-1 p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("sla_current_package")}</div>
            <h2 className="text-2xl font-bold text-primary">{loc(current.name, language)}</h2>
            <p className="text-sm text-muted-foreground">{loc(current.desc, language)}</p>
          </CardContent></Card>
          <Card><CardContent className="space-y-1 p-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" /> {t("sla_operating_hours")}</div>
            <div className="text-sm">{t("sla_business_hours")}</div>
          </CardContent></Card>
        </div>
      </div>

      {/* Card 2 — SLA targets */}
      <Card><CardContent className="space-y-3 p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Clock className="h-5 w-5 text-primary" /> {t("sla_targets")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-xs uppercase text-muted-foreground">
              <th className="py-2 text-start font-medium">{t("sup_priority")}</th>
              <th className="px-3 py-2 text-start font-medium">{t("sla_first_response")}</th>
              <th className="px-3 py-2 text-start font-medium">{t("sla_resolution")}</th>
            </tr></thead>
            <tbody>
              {PRIORITIES.map((p: Priority) => (
                <tr key={p} className={`border-b border-border/60 border-s-4 ${PRIORITY_EDGE[p]}`}>
                  <td className="py-2.5 ps-3"><span className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${PRIORITY_DOT[p]}`} /> {t(p)}</span></td>
                  <td className="px-3 py-2.5 font-medium">{current.targets[p].first}</td>
                  <td className="px-3 py-2.5 font-medium">{current.targets[p].resolution}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent></Card>

      {dialog && (
        <ChangePackageDialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)} direction={dialog}
          current={current} options={dialog === "upgrade" ? higher : lower} tiers={config.sla_tiers} tier={sub.tier} monthly={subRes.monthly_total} />
      )}
    </div>
  );
}
