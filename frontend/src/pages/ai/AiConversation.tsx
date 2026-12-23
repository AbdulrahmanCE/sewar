import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, Pill, cn } from "@solvfast/ui";
import { ChevronLeft, ChevronDown, ChevronRight, Sparkles, User as UserIcon } from "lucide-react";
import { AgentAvatar } from "@/components/agents/parts";
import { OutputTable } from "@/components/ai/OutputTable";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";

/** Full conversation of one log entry (U4 §4.3) — ref-19, restyled to Sewar. */
export default function AiConversation() {
  const { logId = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();
  const data = useApi(["get_conversation", logId], () => api.get_conversation(logId)).data;
  const [showPayload, setShowPayload] = useState<number | null>(null);

  if (!data?.log) return (
    <div className="mx-auto w-full max-w-3xl p-4 md:p-6">
      <button onClick={() => navigate("/ai/logs")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("log_back")}</button>
    </div>
  );
  const { log, agent } = data;
  const agentName = agent ? loc(agent.name, language) : t("log_c_agent");

  return (
    <div className="w-full p-4 md:p-6 space-y-4">
      <button onClick={() => navigate("/ai/logs")} className="flex items-center gap-1 whitespace-nowrap text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("log_back")}</button>

      <Card className="overflow-hidden">
        {/* Chat header */}
        <div className="flex items-center gap-3 border-b border-border bg-muted/30 p-4">
          {agent && <AgentAvatar agentKey={agent.id} name={agent.name} size={32} />}
          <div className="min-w-0">
            <div className="truncate font-semibold">{agentName} · {log.user}</div>
            <div className="text-xs text-muted-foreground">{fill(t("log_messages_thread"), { n: log.turns.length })}</div>
          </div>
        </div>

        {/* Thread */}
        <div className="space-y-5 p-4 md:p-6">
        {log.turns.map((turn, i) => {
          const isUser = turn.role === "user";
          const firstAgent = turn.role === "agent" && log.turns.slice(0, i).every((x) => x.role !== "agent");
          return isUser ? (
            <div key={i} className="flex flex-col items-end gap-1">
              <div className="flex items-center gap-1.5 text-sm font-medium"><span>{log.user}</span><span className="grid h-5 w-5 place-items-center rounded-full bg-muted"><UserIcon className="h-3 w-3 text-muted-foreground" /></span></div>
              <div className="max-w-[80%] rounded-xl bg-primary/10 px-3 py-2 text-sm">{loc(turn.text, language)}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{log.time}</span>
                {turn.payload && <button onClick={() => setShowPayload(showPayload === i ? null : i)} className="flex items-center gap-1 text-primary hover:underline">{showPayload === i ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3 rtl:rotate-180" />} {t("log_req_details")}</button>}
              </div>
              {turn.payload && showPayload === i && <pre className="max-w-[80%] overflow-auto rounded-lg bg-background p-2 text-xs"><code>{turn.payload}</code></pre>}
            </div>
          ) : (
            <div key={i} className="flex gap-2">
              {agent && <AgentAvatar agentKey={agent.id} name={agent.name} size={32} />}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-primary">{agentName}</span>
                  {firstAgent && <Pill className="bg-muted text-muted-foreground font-mono text-xs">{loc(log.action, language)}</Pill>}
                  {firstAgent && <Pill className={log.status === "success" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}>{t(log.status === "success" ? "log_success" : "log_failed")}</Pill>}
                </div>
                <p className={cn("text-sm", log.status === "failed" && i === log.turns.length - 1 && "text-destructive")}>{loc(turn.text, language)}</p>
                {turn.output_table && <OutputTable table={turn.output_table} />}
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{log.time}</span>
                  {turn.credits != null && <span className="inline-flex items-center gap-1"><Sparkles className="h-3 w-3 text-primary" /> {fill(t("log_credits_used"), { n: fmtNum(turn.credits, language) })}</span>}
                  {turn.payload && <button onClick={() => setShowPayload(showPayload === i ? null : i)} className="flex items-center gap-1 text-primary hover:underline">{showPayload === i ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3 rtl:rotate-180" />} {t("log_resp_details")}</button>}
                </div>
                {turn.payload && showPayload === i && <pre className="overflow-auto rounded-lg bg-background p-2 text-xs"><code>{turn.payload}</code></pre>}
              </div>
            </div>
          );
        })}
        </div>
      </Card>
    </div>
  );
}
