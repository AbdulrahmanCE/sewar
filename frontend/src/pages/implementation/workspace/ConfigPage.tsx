import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Label, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@solvfast/ui";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import type { ImplState } from "@/data/types";
import type { AppDef } from "@/lib/implementation/plan";
import { moduleStatus } from "./util";

const WORK = "/system/apps/senaiy-implementation/work";

/** Each Configuration picker reads what was set up in Sayr Studio (I5 §6.1). */
const PICKERS: { key: string; label: string; sayr: string }[] = [
  { key: "life_cycle", label: "iw_cfg_life_cycle", sayr: "life_cycles" },
  { key: "sla", label: "iw_cfg_sla", sayr: "sla_policies" },
  { key: "routing", label: "iw_cfg_routing", sayr: "routing" },
];

export default function ConfigPage({ app, impl }: { app: AppDef; impl: ImplState }) {
  const { t } = useApp();
  const navigate = useNavigate();
  const saved = impl.config[app.key] ?? {};
  const [vals, setVals] = useState<Record<string, string>>({ ...saved });
  const set = (k: string, v: string) => setVals((p) => ({ ...p, [k]: v }));

  const sayr = useApi(["impl_cfg_sources"], async () => ({
    life_cycles: (await api.impl_records("sayr-studio", "life_cycles")).rows,
    sla_policies: (await api.impl_records("sayr-studio", "sla_policies")).rows,
    routing: (await api.impl_records("sayr-studio", "routing")).rows,
  })).data;

  // I15 §4 — Configuration opens filled in: pre-select the first draft for any picker the client hasn't set.
  useEffect(() => {
    if (!sayr) return;
    setVals((prev) => {
      const next = { ...prev }; let changed = false;
      for (const p of PICKERS) {
        if (next[p.key]) continue;
        const first = (sayr[p.sayr as keyof typeof sayr] ?? [])[0]?.data.name;
        if (first) { next[p.key] = first; changed = true; }
      }
      return changed ? next : prev;
    });
  }, [sayr]);

  const save = async () => { await api.impl_save_config(app.key, vals); toast.success(t("iw_cfg_saved")); };

  return (
    <div className="max-w-lg">
      <h2 className="mb-1 text-lg font-bold">{t("iw_cfg_title")}</h2>
      <p className="mb-5 text-sm text-muted-foreground">{t("iw_cfg_subtitle")}</p>

      <div className="space-y-5">
        {PICKERS.map((p) => {
          const skipped = moduleStatus(impl, "sayr-studio", p.sayr) === "skipped";
          const rows = (sayr?.[p.sayr as keyof typeof sayr] ?? []);
          const options = rows.map((r) => r.data.name).filter(Boolean);
          const empty = !skipped && options.length === 0;
          return (
            <div key={p.key} className="space-y-1.5" data-sel={`${t("iw_cfg_title")} › ${t(p.label)}`}>
              <Label htmlFor={`cfg-${p.key}`}>{t(p.label)}</Label>
              {skipped ? (
                <Select value={vals[p.key] ?? "__default__"} onValueChange={(v) => set(p.key, v)}>
                  <SelectTrigger id={`cfg-${p.key}`}><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="__default__">{t("iw_cfg_default_from_sayr")}</SelectItem></SelectContent>
                </Select>
              ) : empty ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Select disabled value="">
                    <SelectTrigger id={`cfg-${p.key}`} className="flex-1"><SelectValue placeholder={t("iw_cfg_setup_first")} /></SelectTrigger>
                    <SelectContent />
                  </Select>
                  <Button variant="secondary" size="sm" onClick={() => navigate(`${WORK}/sayr-studio/${p.sayr}`)}>{t("iw_cfg_go_setup")}</Button>
                </div>
              ) : (
                <Select value={vals[p.key] ?? ""} onValueChange={(v) => set(p.key, v)}>
                  <SelectTrigger id={`cfg-${p.key}`}><SelectValue placeholder={t("iw_cfg_pick")} /></SelectTrigger>
                  <SelectContent>{options.map((o, i) => <SelectItem key={i} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6">
        <Button onClick={save}>{t("iw_cfg_save")}</Button>
      </div>
    </div>
  );
}
