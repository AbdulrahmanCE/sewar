import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button, ListView, Pill, type ColumnDef } from "@solvfast/ui";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { StatusChip } from "@/components/StatusChip";
import { AgentAvatar } from "@/components/agents/parts";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import type { SupportRequest } from "@/data/types";

type Row = SupportRequest & { _subject: string };

export default function Requests() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const config = useConfig();
  const requests = (useApi(["list_requests"], api.list_requests).data?.requests ?? []) as SupportRequest[];

  const rows = useMemo<Row[]>(() => requests.map((r) => ({ ...r, _subject: loc(r.subject, language) })), [requests, language]);

  // The single Filter button (like the marketplace): search by name, filter by Status · Category · Priority.
  const columns = useMemo<ColumnDef<Row>[]>(() => {
    if (!config) return [];
    const statusOpts = config.lifecycles.support_request.map((s) => ({ value: s.key, label: loc(s.label, language) }));
    const prioOpts = config.lifecycles.request_priority.map((s) => ({ value: s.key, label: loc(s.label, language) }));
    const catOpts = [...new Set(requests.map((r) => r.category))].map((c) => ({ value: c, label: t(`sup_cat_${c}`) }));
    return [
      { key: "_subject", label: { ar: "الطلب", en: "Request" }, type: "text", render: (r: Row) => (
        <div className="flex min-w-0 items-center gap-2">
          {r.category === "ai_agents" && (r.agent_avatar || r.agent_id) && <AgentAvatar agentKey={r.agent_avatar ?? r.agent_id!} name={r.subject} size={32} />}
          <div className="min-w-0"><div className="truncate font-medium">{loc(r.subject, language)}</div><div className="text-xs text-muted-foreground">{r.id}</div></div>
        </div>
      ) },
      { key: "category", label: { ar: "الفئة", en: "Category" }, type: "select", options: catOpts, render: (r: Row) => <Pill className="bg-muted text-muted-foreground">{t(`sup_cat_${r.category}`)}</Pill> },
      { key: "status", label: { ar: "الحالة", en: "Status" }, type: "select", options: statusOpts, render: (r: Row) => <StatusChip lifecycle="support_request" value={r.status} /> },
      { key: "priority", label: { ar: "الأولوية", en: "Priority" }, type: "select", options: prioOpts, render: (r: Row) => <StatusChip lifecycle="request_priority" value={r.priority} /> },
      { key: "updated", label: { ar: "آخر تحديث", en: "Updated" }, type: "date", render: (r: Row) => <span className="text-muted-foreground">{r.updated.slice(0, 10)}</span> },
    ];
  }, [config, requests, language, t]);

  if (!config) return null;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <PageHeader title={t("sup_requests_title")} actions={<Button onClick={() => navigate("/help/requests/new")}><Plus className="h-4 w-4" /> {t("sup_new_request")}</Button>} />

      <ListView<Row>
        rows={rows}
        rowKey={(r) => r.id}
        storage={null}
        pageSize={50}
        viewKey="HelpRequests"
        searchFields={["_subject", "id"]}
        controls={{ search: true, filter: true, columns: true }}
        onRowClick={(r) => navigate(`/help/requests/${r.id}`)}
        columns={columns}
      />
    </div>
  );
}
