import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, Button } from "@solvfast/ui";
import { ChevronLeft, ChevronDown, ChevronRight } from "lucide-react";
import { AgentAvatar } from "@/components/agents/parts";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtNum } from "@/lib/format";

export default function Conversation() {
  const { logId = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();
  const data = useApi(["get_conversation", logId], () => api.get_conversation(logId)).data;
  const [showPayload, setShowPayload] = useState<number | null>(null);

  if (!data?.log) return (
    <div className="mx-auto w-full max-w-3xl p-4 md:p-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("log_title")}</button>
    </div>
  );
  const { log, agent } = data;

  return (
    <div className="mx-auto w-full max-w-3xl p-4 md:p-6 space-y-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("log_title")}</button>
      <div className="flex items-center gap-2">
        {agent && <AgentAvatar agentKey={agent.id} name={agent.name} size={32} />}
        <h1 className="text-lg font-bold">{agent ? loc(agent.name, language) : ""} · {log.user}</h1>
      </div>

      <div className="space-y-3">
        {log.turns.map((turn, i) => (
          <div key={i} className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] space-y-2 rounded-xl p-3 text-sm ${turn.role === "user" ? "bg-primary/10" : "bg-muted"}`}>
              <div className="text-xs text-muted-foreground">{turn.role === "user" ? log.user : (agent ? loc(agent.name, language) : t("log_c_agent"))}{turn.credits != null ? ` · ${fmtNum(turn.credits, language)} ${t("ag_credits")}` : ""}</div>
              <p className="whitespace-pre-wrap">{loc(turn.text, language)}</p>
              {turn.payload && (
                <div>
                  <button onClick={() => setShowPayload(showPayload === i ? null : i)} className="flex items-center gap-1 text-xs text-primary hover:underline">
                    {showPayload === i ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />} {t("log_payload")}
                  </button>
                  {showPayload === i && <pre className="mt-1 overflow-x-auto rounded-lg bg-background p-2 text-xs"><code>{turn.payload}</code></pre>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
