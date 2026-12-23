import React, { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Pill, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, cn } from "@solvfast/ui";
import { ChevronDown, ChevronRight, Sparkles, MessagesSquare } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { AgentAvatar } from "@/components/agents/parts";
import { OutputTable } from "@/components/ai/OutputTable";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";

type Mode = "both" | "agent" | "user";
const PAGE = 25;

/** AI Agents Logs inside Sewar (U4 §4) — matches refs 17–19, restyled to the Sewar theme. */
export default function AiLogs() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [agent, setAgent] = useState<string>(params.get("agent") ?? "all");
  const [user, setUser] = useState<string>("all");
  const [mode, setMode] = useState<Mode>(params.get("agent") ? "agent" : "both");
  const [open, setOpen] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  // §4.1 — the segmented control clears the hidden filter.
  const setModeAndClear = (m: Mode) => { setMode(m); if (m === "agent") setUser("all"); if (m === "user") setAgent("all"); setPage(0); };

  const data = useApi(["get_agent_logs", agent, user], () => api.get_agent_logs(agent === "all" ? undefined : agent, user === "all" ? undefined : user)).data;
  if (!data) return null;
  const sorted = data.rows.slice().sort((a, b) => b.time.localeCompare(a.time));
  const rows = sorted.slice(page * PAGE, page * PAGE + PAGE);
  // The filtered-out dimension's column disappears too (agent mode hides User; user mode hides AI Agent).
  const showAgent = mode !== "user";
  const showUser = mode !== "agent";
  const colCount = 6 + (showAgent ? 1 : 0) + (showUser ? 1 : 0);

  return (
    <div className="p-4 md:p-6 space-y-5">
      <PageHeader title={t("log_title")} />

      {/* Filters — dropdowns (start) · segmented (end) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {mode !== "agent" && (
            <Select value={user} onValueChange={(v) => { setUser(v); setPage(0); }}><SelectTrigger className="h-9 w-48"><SelectValue placeholder={t("log_all_users")} /></SelectTrigger><SelectContent>
              <SelectItem value="all">{t("log_all_users")}</SelectItem>
              {data.users.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
            </SelectContent></Select>
          )}
          {mode !== "user" && (
            <Select value={agent} onValueChange={(v) => { setAgent(v); setPage(0); }}><SelectTrigger className="h-9 w-56"><SelectValue placeholder={t("log_all_agents")} /></SelectTrigger><SelectContent>
              <SelectItem value="all">{t("log_all_agents")}</SelectItem>
              {data.agents.map((a) => <SelectItem key={a.id} value={a.id}>{loc(a.name, language)}</SelectItem>)}
            </SelectContent></Select>
          )}
        </div>
        <div className="flex rounded-lg border border-border p-0.5 text-sm">
          {(["both", "agent", "user"] as Mode[]).map((m) => (
            <button key={m} onClick={() => setModeAndClear(m)} className={cn("rounded-md px-3 py-1", mode === m ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:text-foreground")}>{t(`log_mode_${m}`)}</button>
          ))}
        </div>
      </div>

      <Card><CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-start text-muted-foreground">
              <th className="px-3 py-2.5" />
              {showAgent && <th className="px-3 py-2.5 text-start font-medium">{t("log_c_agent")}</th>}
              {showUser && <th className="px-3 py-2.5 text-start font-medium">{t("log_c_user")}</th>}
              <th className="px-3 py-2.5 text-start font-medium">{t("log_c_request")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("log_c_action")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("log_c_credits")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("log_c_status")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("log_c_time")}</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => {
                const expandable = r.turns.length > 0;
                const expanded = open === r.id;
                return (
                  <React.Fragment key={r.id}>
                    <tr onClick={() => expandable && setOpen(expanded ? null : r.id)} className={cn("border-b border-border/60", expandable && "cursor-pointer hover:bg-muted/40")}>
                      <td className="w-8 ps-3"><span className="flex items-center">{expandable ? (expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />) : <span className="w-3.5" />}</span></td>
                      {showAgent && <td className="py-2.5 pe-3"><span className="flex items-center gap-2"><AgentAvatar agentKey={r.agent_id} name={r.agent} size={32} /> <span className="whitespace-nowrap font-medium">{loc(r.agent, language)}</span></span></td>}
                      {showUser && <td className="whitespace-nowrap px-3 py-2.5">{r.user}</td>}
                      <td className="max-w-[240px] truncate px-3 py-2.5">{loc(r.request, language)}</td>
                      <td className="px-3 py-2.5"><Pill className="whitespace-nowrap bg-muted text-muted-foreground">{loc(r.action, language)}</Pill></td>
                      <td className="px-3 py-2.5"><span className="inline-flex items-center gap-1 whitespace-nowrap"><Sparkles className="h-3.5 w-3.5 text-primary" /> {fmtNum(r.credits, language)}</span></td>
                      <td className="px-3 py-2.5"><Pill className={r.status === "success" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}>{t(r.status === "success" ? "log_success" : "log_failed")}</Pill></td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">{r.time}</td>
                    </tr>
                    {expanded && (
                      <tr className="border-b border-border/60 bg-muted/20"><td colSpan={colCount} className="p-5">
                        <ExpandedLog r={r} onConversation={() => navigate(`/ai/logs/${r.id}`)} />
                      </td></tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent></Card>

      {sorted.length > PAGE && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{fill(t("ag_page_of"), { from: page * PAGE + 1, to: Math.min((page + 1) * PAGE, sorted.length), total: sorted.length })}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => { setOpen(null); setPage((p) => p - 1); }}>{t("back")}</Button>
            <Button variant="secondary" size="sm" disabled={(page + 1) * PAGE >= sorted.length} onClick={() => { setOpen(null); setPage((p) => p + 1); }}>{t("next")}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Payload({ label, json }: { label: string; json?: string }) {
  const [show, setShow] = useState(false);
  if (!json) return null;
  return (
    <div>
      <button onClick={() => setShow((v) => !v)} className="flex items-center gap-1 text-xs text-primary hover:underline">
        {show ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />} {label}
      </button>
      {show && <pre className="mt-1 max-h-48 overflow-auto rounded-lg bg-background p-2 text-xs"><code>{json}</code></pre>}
    </div>
  );
}

function ExpandedLog({ r, onConversation }: { r: { request: { ar: string; en: string }; response: { ar: string; en: string }; output_table?: import("@/data/types").AgentOutputTable; credits: number; status: string; fail_reason?: { ar: string; en: string }; turns: { role: string; payload?: string }[] }; onConversation: () => void }) {
  const { t, language } = useApp();
  const reqPayload = r.turns.find((x) => x.role === "agent" && x.payload)?.payload;
  const respPayload = [...r.turns].reverse().find((x) => x.role === "agent" && x.payload)?.payload;
  return (
    <div className="space-y-4">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase text-muted-foreground">{t("log_full_user_request")}</div>
          <p className="text-sm">{loc(r.request, language)}</p>
          <Payload label={t("log_view_req_payload")} json={reqPayload} />
        </div>
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase text-muted-foreground">{t("log_ai_response")}</div>
          <p className={cn("text-sm", r.status === "failed" && "text-destructive")}>{loc(r.response, language)}</p>
          <Payload label={t("log_view_resp_payload")} json={respPayload} />
        </div>
      </div>
      {r.output_table && (
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase text-muted-foreground">{t("log_output_title")}</div>
          <OutputTable table={r.output_table} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
        <Button variant="secondary" size="sm" onClick={onConversation}><MessagesSquare className="h-4 w-4" /> {t("log_view_conversation")}</Button>
        <span className="inline-flex items-center gap-1 text-sm text-muted-foreground"><Sparkles className="h-3.5 w-3.5 text-primary" /> {fill(t("log_credits_used"), { n: r.credits })}</span>
      </div>
    </div>
  );
}
