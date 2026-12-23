import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Pill } from "@solvfast/ui";
import { Cable, Database, Plug } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { HelpRequestFlow } from "@/components/implementation/HelpRequestFlow";
import type { ImplPaidItem, ImplItemStatus } from "@/data/types";

const WORK = "/system/apps/senaiy-implementation/work";
const STATUS_STYLE: Record<ImplItemStatus, string> = {
  needs_setup: "bg-warning/15 text-warning",
  connected: "bg-success/15 text-success",
  moves_at_publish: "bg-info/15 text-info",
  team_on_it: "bg-info/15 text-info",
  live: "bg-success/15 text-success",
};

/** "Connections and data" (I10 §4) — the status list (Connected · Moves at publish · Our team is on it · Needs
 * setup), with the team-hours balance + Book in the header. No prices, no Pay. */
export default function ConnectionsDataCard() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const data = useApi(["get_impl_items"], api.get_impl_items).data;
  const th = useApi(["get_team_hours"], api.get_team_hours).data;
  const [help, setHelp] = useState(false);
  if (!data) return null;
  const { items } = data;

  return (
    <Card><CardContent className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[16px] font-bold"><Plug className="h-5 w-5 text-primary" /> {t("i7_card_title")}</h2>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">{fill(t("i7_team_hours_left"), { n: th?.left ?? 0 })}</span>
          <Button variant="secondary" size="sm" onClick={() => setHelp(true)}>{t("i7_book")}</Button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("i7_card_empty")}</p>
      ) : (
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                {it.kind === "connection" ? <Cable className="h-4 w-4" /> : <Database className="h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{loc(it.name, language)}</div>
                {it.status === "team_on_it" && it.session_date && <div className="text-xs text-muted-foreground">{it.session_date}</div>}
                {it.kind === "data" && it.rows ? <div className="text-xs text-muted-foreground">{it.rows.toLocaleString()}</div> : null}
              </div>
              <Pill className={STATUS_STYLE[it.status]}>{t(`i7_status_${it.status}`)}</Pill>
              {rowAction(it)}
            </div>
          ))}
        </div>
      )}

      {help && <HelpRequestFlow open onOpenChange={(v) => !v && setHelp(false)} prefill={{ type: "connect_system" }} />}
    </CardContent></Card>
  );

  function rowAction(it: ImplPaidItem) {
    if (it.status === "team_on_it" && it.request_id) return <Button size="sm" variant="text" onClick={() => navigate(`/help/requests/${it.request_id}`)}>{t("th_view_request")}</Button>;
    if (it.kind === "data" && it.app && it.module) return <Button size="sm" variant="text" onClick={() => navigate(`${WORK}/${it.app}/${it.module}`)}>{t("i7_open")}</Button>;
    if (it.kind === "connection") return <Button size="sm" variant="text" onClick={() => navigate(`${WORK}/sayr-studio/connectors`)}>{t("i7_open")}</Button>;
    return null;
  }
}
