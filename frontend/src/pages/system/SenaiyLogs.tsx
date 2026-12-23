import React, { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Pill, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@solvfast/ui";
import { ChevronDown, ChevronRight } from "lucide-react";
import { AgentAvatar } from "@/components/agents/parts";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtNum } from "@/lib/format";

type Mode = "both" | "agent" | "user";
const PAGE = 15;

export default function SenaiyLogs() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [agent, setAgent] = useState<string>(params.get("agent") ?? "all");
  const [user, setUser] = useState<string>("all");
  // Opened from Sewar with an agent → start on "By AI Agent" (R6 §6.1).
  const [mode, setMode] = useState<Mode>(params.get("agent") ? "agent" : "both");
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const data = useApi(["get_agent_logs", agent, user], () => api.get_agent_logs(agent === "all" ? undefined : agent, user === "all" ? undefined : user)).data;
  if (!data) return null;
  const rows = data.rows.slice(0, limit);

  return (
    <div className="mx-auto w-full max-w-6xl p-4 md:p-6 space-y-5">
      <h1 className="text-xl font-bold">{t("log_title")}</h1>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-border p-0.5 text-sm">
          {(["both", "agent", "user"] as Mode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-md px-3 py-1 ${mode === m ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground"}`}>{t(`log_mode_${m}`)}</button>
          ))}
        </div>
        {mode !== "user" && (
          <Select value={agent} onValueChange={setAgent}><SelectTrigger className="h-9 w-56"><SelectValue placeholder={t("log_agent")} /></SelectTrigger><SelectContent>
            <SelectItem value="all">{t("log_all_agents")}</SelectItem>
            {data.agents.map((a) => <SelectItem key={a.id} value={a.id}>{loc(a.name, language)}</SelectItem>)}
          </SelectContent></Select>
        )}
        {mode !== "agent" && (
          <Select value={user} onValueChange={setUser}><SelectTrigger className="h-9 w-56"><SelectValue placeholder={t("log_user")} /></SelectTrigger><SelectContent>
            <SelectItem value="all">{t("log_all_users")}</SelectItem>
            {data.users.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
          </SelectContent></Select>
        )}
      </div>

      <Card><CardContent className="p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-start text-muted-foreground">
            <th className="px-3 py-2 text-start font-medium">{t("log_c_agent")}</th>
            <th className="px-3 py-2 text-start font-medium">{t("log_c_user")}</th>
            <th className="px-3 py-2 text-start font-medium">{t("log_c_request")}</th>
            <th className="px-3 py-2 text-start font-medium">{t("log_c_action")}</th>
            <th className="px-3 py-2 text-start font-medium">{t("log_c_credits")}</th>
            <th className="px-3 py-2 text-start font-medium">{t("log_c_status")}</th>
            <th className="px-3 py-2 text-start font-medium">{t("log_c_time")}</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const expandable = r.turns.length > 0;
              const expanded = open === r.id;
              return (
                <React.Fragment key={r.id}>
                  <tr onClick={() => expandable && setOpen(expanded ? null : r.id)} className={`border-b border-border/60 ${expandable ? "cursor-pointer hover:bg-muted/50" : ""}`}>
                    <td className="px-3 py-2"><span className="flex items-center gap-2">{expandable ? (expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />) : <span className="w-3.5" />}<AgentAvatar agentKey={r.agent_id} name={r.agent} size={32} /> {loc(r.agent, language)}</span></td>
                    <td className="px-3 py-2">{r.user}</td>
                    <td className="max-w-[220px] truncate px-3 py-2">{loc(r.request, language)}</td>
                    <td className="max-w-[200px] truncate px-3 py-2">{loc(r.action, language)}</td>
                    <td className="px-3 py-2">{fmtNum(r.credits, language)}</td>
                    <td className="px-3 py-2"><Pill className={r.status === "success" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}>{t(r.status === "success" ? "log_success" : "log_failed")}</Pill></td>
                    <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{r.time}</td>
                  </tr>
                  {expanded && (
                    <tr className="border-b border-border/60 bg-muted/30"><td colSpan={7} className="px-3 py-3">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2"><span className="text-muted-foreground">{t("log_full_request")}: </span>{loc(r.request, language)}{r.channel && <Pill className="bg-muted text-muted-foreground">{t(`log_ch_${r.channel}`)}</Pill>}</div>
                        {r.status === "failed" && r.fail_reason && <div className="text-destructive">{t("log_failed")}: {loc(r.fail_reason, language)}</div>}
                        <div><span className="text-muted-foreground">{t("log_ai_response")}: </span>{loc(r.response, language)}</div>
                        <div><span className="text-muted-foreground">{t("log_output")}: </span>{loc(r.output, language)}</div>
                        <Button variant="secondary" size="sm" onClick={() => navigate(`/system/apps/senaiy-agentic-system/logs/${r.id}`)}>{t("log_view_conversation")}</Button>
                      </div>
                    </td></tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </CardContent></Card>

      {limit < data.rows.length && <div className="text-center"><Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE)}>{t("log_load_more")}</Button></div>}
    </div>
  );
}
