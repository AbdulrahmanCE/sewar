import { useParams } from "react-router-dom";
import { PageHeader } from "@/components/layouts/PageHeader";
import { AgentHeaderCard, AgentSections, type ApiAgent } from "@/components/agents/parts";
import { HireCard } from "@/components/agents/HireCard";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";

export default function HirePage() {
  const { id = "" } = useParams();
  const { t } = useApp();
  const agent = useApi(["get_agent", id], () => api.get_agent(id)).data?.agent as ApiAgent | null | undefined;
  if (!agent) return <div className="p-4 md:p-6"><PageHeader title={t("ag_hire_an")} backTo="/marketplace/ai?type=agents" /></div>;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={t("ag_hire_an")} backTo="/marketplace/ai?type=agents" />
      <AgentHeaderCard agent={agent} avatarSize={56} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:order-2 xl:col-span-1">
          <HireCard agent={agent} />
        </div>
        <div className="xl:order-1 xl:col-span-2"><AgentSections agent={agent} /></div>
      </div>
    </div>
  );
}
