import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button } from "@solvfast/ui";
import { Plus, Sparkles, BarChart3, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { AgentAvatar, PlanChip, CreditsBar, type ApiAgent } from "@/components/agents/parts";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";

export default function AgentTeam() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const agents = (useApi(["list_hired_agents"], api.list_hired_agents).data?.agents ?? []) as ApiAgent[];

  return (
    <div className="p-4 md:p-6 space-y-6">
      <PageHeader title={t("ag_team_title")} actions={
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate("/help/requests/new?type=new_custom_agent")}><Sparkles className="h-4 w-4" /> {t("ag_request_custom")}</Button>
          <Button onClick={() => navigate("/agents/hire")}><Plus className="h-4 w-4" /> {t("ag_hire_agent")}</Button>
        </div>
      } />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((a) => {
          const allowance = a.credits_allowance ?? a.ft_allowance;
          const overtime = a.overtime_credits ?? 0;
          const stop = (e: React.SyntheticEvent) => e.stopPropagation();
          return (
            <Card key={a.id} role="button" tabIndex={0}
              onClick={() => navigate(`/agents/${a.id}`)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(`/agents/${a.id}`); } }}
              className="cursor-pointer outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={loc(a.name, language)}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start gap-3">
                  <AgentAvatar agentKey={a.id} name={a.name} size={56} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{loc(a.name, language)}</div>
                    {a.core_name && <div className="truncate text-xs text-muted-foreground">{loc(a.core_name, language)}</div>}
                  </div>
                  <PlanChip planKey={a.hired_plan_key} />
                </div>

                <p className="line-clamp-2 text-sm text-muted-foreground">{loc(a.desc, language)}</p>

                <div className="space-y-1">
                  <div className="text-sm"><span className="font-medium">{fmtNum(a.credits_used, language)} / {fmtNum(allowance, language)}</span> <span className="text-muted-foreground">{t("ag_credits_this_cycle")}</span></div>
                  <CreditsBar used={a.credits_used} allowance={allowance} />
                  {overtime > 0 && <div className="text-xs text-muted-foreground">{fill(t("ag_overtime_left"), { n: fmtNum(overtime, language) })}</div>}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-border pt-3" onClick={stop} onKeyDown={stop}>
                  <Button variant="secondary" size="sm" className="w-full" onClick={() => navigate(`/agents/credits?agent=${a.id}`)}><BarChart3 className="h-4 w-4" /> {t("ag_consumption")}</Button>
                  <Button variant="secondary" size="sm" className="w-full" onClick={() => navigate(`/ai/logs?agent=${a.id}`)}><ScrollText className="h-4 w-4" /> {t("ag_logs")}</Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
