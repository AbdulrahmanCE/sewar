import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Textarea, Pill } from "@solvfast/ui";
import { CheckCircle2, Paperclip, Mail, CreditCard, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { StatusChip } from "@/components/StatusChip";
import { AgentAvatar } from "@/components/agents/parts";
import { ApproveHoursDialog } from "@/components/support/ApproveHoursDialog";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import { useAppNames } from "@/hooks/useAppNames";
import * as api from "@/services/api";
import { loc, fmtSar } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { slaTimers, type Timer, type TimerState } from "@/lib/support";
import type { SupportRequest, SupportDecision } from "@/data/types";

const STAGES = ["new", "in_progress", "waiting_for_you", "resolved", "closed"];
const CLIENT_EMAIL = "zeina@rihlat.sa";

export default function RequestPage() {
  const { id = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();
  const config = useConfig();
  const appName = useAppNames();
  const req = useApi(["get_request", id], () => api.get_request(id)).data?.request as SupportRequest | undefined;
  const hiredAgents = useApi(["list_hired_agents"], api.list_hired_agents).data?.agents ?? [];
  const agentOf = (aid?: string) => hiredAgents.find((a) => a.id === aid);

  if (!config) return null;
  if (!req) return <div className="p-4 md:p-6"><PageHeader title={t("sup_requests_title")} backTo="/help/requests" /><p className="text-muted-foreground">{t("sup_not_found")}</p></div>;

  const r = req;
  const stageIdx = STAGES.indexOf(r.status);
  const pkg = config.support_packages.find((p) => p.key === config.current_support_package)!;
  const timers = slaTimers(r, pkg, config.now);
  const p2 = (n: number) => String(n).padStart(2, "0");
  const fmtDue = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;

  return (
    <div className="p-4 md:p-6 space-y-5">
      <PageHeader title={`${r.id} · ${loc(r.subject, language)}`} backTo="/help/requests"
        actions={<div className="flex items-center gap-2"><StatusChip lifecycle="request_priority" value={r.priority} /><StatusChip lifecycle="support_request" value={r.status} /></div>} />

      {r.status === "waiting_for_you" && (
        <div className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>{fill(t("sup_waiting_strip"), { email: CLIENT_EMAIL })}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Start column */}
        <div className="space-y-4 lg:col-span-2">
          {r.estimate?.status === "pending" && <EstimateCard req={r} d={r.estimate} />}
          {r.more_hours?.status === "pending" && <MoreHoursCard req={r} d={r.more_hours} />}
          {r.hours_pay_due !== undefined && <PayImplCard req={r} />}
          {r.resolved_card && <ResolvedCard req={r} />}
          {r.agent_ready && <AgentReadyCard req={r} />}

          {/* What you sent */}
          <Card><CardContent className="space-y-2 p-5 text-sm">
            <h2 className="text-sm font-semibold">{t("sup_what_you_sent")}</h2>
            <Row k={t("sup_category")} v={t(`sup_cat_${r.category}`)} />
            <Row k={t("sup_type")} v={t(`sup_type_${r.type}`)} />
            {r.agent_id && agentOf(r.agent_id) ? (
              <Row k={t("sup_which_agent")} v={
                <button onClick={() => navigate(`/agents/${r.agent_id}`)} className="inline-flex items-center gap-2 text-primary hover:underline">
                  <AgentAvatar agentKey={r.agent_id} name={agentOf(r.agent_id)!.name} size={32} /> {loc(agentOf(r.agent_id)!.name, language)}
                </button>} />
            ) : r.category === "ai_agents" && r.agent_avatar ? (
              <Row k={t("sup_which_agent")} v={
                <span className="inline-flex items-center gap-2"><AgentAvatar agentKey={r.agent_avatar} name={r.subject} size={32} /> {loc(r.subject, language).replace(/^[^:：]*[:：]\s*/, "")}</span>} />
            ) : null}
            {r.project_id && <Row k={t("sup_f_project")} v={`${appName(r.project_id)}${r.version ? ` · v${r.version}` : ""}`} />}
            {r.app_id && <Row k={t("sup_f_app")} v={appName(r.app_id)} />}
            {r.hours_needed !== undefined && <Row k={t("sup_f_hours")} v={`${r.hours_needed} ${t("sup_hours_word")}`} />}
            {r.session_topic && <Row k={t("sup_f_session_topic")} v={loc(r.session_topic, language)} />}
            {r.session_slot && <Row k={t("sup_f_session_slot")} v={r.session_slot.replace("|", " · ")} />}
            {r.meet_via && <Row k={t("sup_meet_via")} v={t(r.meet_via === "online" ? "sup_meet_online" : "sup_meet_phone")} />}
            {r.phone && <Row k={t("sup_phone")} v={r.phone} />}
            {r.agent_works_in && r.agent_works_in.length > 0 && <Row k={t("sup_agent_apps")} v={r.agent_works_in.map((a) => appName(a)).join(language === "ar" ? "، " : ", ")} />}
            {r.agent_needs_approval && <Row k={t("sup_agent_approval")} v={loc(r.agent_needs_approval, language)} />}
            {r.agent_reports_to && <Row k={t("sup_agent_reports")} v={config.staff.find((s) => s.id === r.agent_reports_to)?.name ?? r.agent_reports_to} />}
            {r.what_for && <Row k={t("sup_f_what_for")} v={loc(r.what_for, language)} />}
            {r.what && <Row k={r.category === "implementation" ? t("iw_expert_msg_label") : t("sup_f_what")} v={loc(r.what, language)} />}
            {r.impl_module && (() => {
              const [appKey, modKey] = r.impl_module.split(":");
              return <Row k={t("iw_expert_module_label")} v={
                <button onClick={() => navigate(`/system/apps/senaiy-implementation/work/${appKey}/${modKey}`)} className="text-primary hover:underline">{t("iw_open_in_impl")}</button>
              } />;
            })()}
            {r.impl_excerpt && (
              <details className="pt-1 text-xs text-muted-foreground">
                <summary className="cursor-pointer select-none hover:text-foreground">{t("iw_chat_excerpt")}</summary>
                <pre className="mt-1.5 whitespace-pre-wrap rounded-lg border border-border bg-muted/30 p-2 font-sans">{loc(r.impl_excerpt, language)}</pre>
              </details>
            )}
            {r.attachments.length > 0 && <div className="flex flex-wrap items-center gap-1.5 pt-1">{r.attachments.map((a) => <Pill key={a} className="bg-muted text-muted-foreground"><Paperclip className="h-3 w-3" /> {a}</Pill>)}</div>}
          </CardContent></Card>

          {/* History */}
          <Card><CardContent className="space-y-3 p-5">
            <h2 className="text-sm font-semibold">{t("sup_history")}</h2>
            <ol className="space-y-2">
              {r.history.map((h, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <span className="h-2 w-2 rounded-full bg-primary/60" />
                  <span className="font-medium">{loc(config.lifecycles.support_request.find((x) => x.key === h.status)?.label ?? { ar: h.status, en: h.status }, language)}</span>
                  <span className="text-muted-foreground">· {h.at.slice(0, 16)}</span>
                </li>
              ))}
            </ol>
          </CardContent></Card>
        </div>

        {/* End column */}
        <div className="space-y-4">
          <Card><CardContent className="space-y-3 p-5">
            <h2 className="text-sm font-semibold">{t("sup_status")}</h2>
            <ol className="space-y-2">
              {STAGES.map((s, i) => (
                <li key={s} className="flex items-center gap-2 text-sm">
                  <span className={`h-2.5 w-2.5 rounded-full ${i < stageIdx ? "bg-success" : i === stageIdx ? "bg-primary" : "bg-muted"}`} />
                  <span className={i === stageIdx ? "font-semibold" : "text-muted-foreground"}>{loc(config.lifecycles.support_request.find((x) => x.key === s)!.label, language)}</span>
                </li>
              ))}
            </ol>
          </CardContent></Card>

          {/* Service level — three timers */}
          <Card><CardContent className="space-y-3 p-5">
            <h2 className="text-sm font-semibold">{t("sla_service_level")}</h2>
            <TimerRow label={t("sla_first_response")} timer={timers.first} dueLabel={fmtDue(timers.first.due)} />
            {timers.every && <TimerRow label={t("sla_every_response")} timer={timers.every} dueLabel={fmtDue(timers.every.due)} isEvery />}
            <TimerRow label={t("sla_resolution")} timer={timers.resolution} dueLabel={fmtDue(timers.resolution.due)} />
          </CardContent></Card>

          {r.assignee && (
            <Card><CardContent className="space-y-1 p-5 text-sm">
              <h2 className="text-sm font-semibold">{t("sup_handled_by")}</h2>
              <div>{r.assignee}{r.assignee_role ? ` · ${r.assignee_role === "expert" ? t("sup_role_expert") : t("sup_role_support")}` : ""}</div>
            </CardContent></Card>
          )}
        </div>
      </div>
    </div>
  );
}

const STATE_STYLE: Record<TimerState, { key: string; cls: string }> = {
  on_track: { key: "sla_on_track", cls: "text-success" },
  at_risk: { key: "sla_at_risk", cls: "text-warning" },
  breached: { key: "sla_breached", cls: "text-destructive" },
  met: { key: "sup_met", cls: "text-success" },
  missed: { key: "sla_missed", cls: "text-destructive" },
  paused: { key: "sla_paused", cls: "text-muted-foreground" },
};
function TimerRow({ label, timer, dueLabel, isEvery }: { label: string; timer: Timer; dueLabel: string; isEvery?: boolean }) {
  const { t } = useApp();
  const st = STATE_STYLE[timer.state];
  const showDue = timer.state !== "paused" && timer.state !== "met" && timer.state !== "missed";
  return (
    <div className="flex items-start justify-between gap-3 border-t border-border pt-2 text-sm first:border-0 first:pt-0">
      <div><div className="font-medium">{label}</div>{showDue && <div className="text-xs text-muted-foreground">{fill(t(isEvery ? "sla_next_due" : "sla_due"), { date: dueLabel })}</div>}</div>
      <span className={`shrink-0 font-medium ${st.cls}`}>{t(st.key)}</span>
    </div>
  );
}

function EstimateCard({ req, d }: { req: SupportRequest; d: SupportDecision }) {
  const { t, language } = useApp();
  const config = useConfig();
  const [open, setOpen] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <DecisionCard title={t("sup_estimate")} icon={<CreditCard className="h-5 w-5 text-primary" />}>
      <p className="text-sm">{fill(t("sup_estimate_line"), { who: d.assignee ?? "", hours: d.hours, amount: fmtSar(d.amount, language) })}{d.note ? ` «${loc(d.note, language)}»` : ""}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setOpen(true)}>{fill(t("sup_approve_hours"), { hours: d.hours })}</Button>
        <Button size="sm" variant="secondary" onClick={() => setDeclining((v) => !v)}>{t("sup_decline")}</Button>
      </div>
      {declining && (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("sup_decline_reason")} />
          <Button size="sm" variant="secondary" disabled={!reason.trim()} onClick={async () => { await api.decline_estimate(req.id, reason.trim()); toast.success(t("sup_declined")); }}>{t("sup_decline")}</Button>
        </div>
      )}
      {open && <ApproveHoursDialog open={open} onOpenChange={setOpen} requestId={req.id} which="estimate" hours={d.hours} amount={d.amount} rate={config?.expert_rate} />}
    </DecisionCard>
  );
}
function MoreHoursCard({ req, d }: { req: SupportRequest; d: SupportDecision }) {
  const { t, language } = useApp();
  const config = useConfig();
  const [open, setOpen] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const newTotal = (req.estimate?.hours ?? 0) + d.hours;
  const newAmount = (req.estimate?.amount ?? 0) + d.amount;
  return (
    <DecisionCard title={t("sup_more_hours")} icon={<CreditCard className="h-5 w-5 text-primary" />}>
      <p className="text-sm">{fill(t("sup_more_hours_line"), { who: req.assignee ?? "", hours: d.hours, amount: fmtSar(d.amount, language) })}{d.reason ? ` ${fill(t("sup_reason"), { reason: loc(d.reason, language) })}` : ""}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setOpen(true)}>{fill(t("sup_approve_hours"), { hours: d.hours })}</Button>
        <Button size="sm" variant="secondary" onClick={() => setDeclining((v) => !v)}>{t("sup_decline")}</Button>
      </div>
      {declining && (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("sup_decline_reason")} />
          <Button size="sm" variant="secondary" disabled={!reason.trim()} onClick={async () => { await api.decline_more_hours(req.id, reason.trim()); toast.success(t("sup_declined")); }}>{t("sup_decline")}</Button>
        </div>
      )}
      {open && <ApproveHoursDialog open={open} onOpenChange={setOpen} requestId={req.id} which="more_hours" hours={d.hours} amount={d.amount} rate={config?.expert_rate} totalHours={newTotal} totalAmount={newAmount} />}
    </DecisionCard>
  );
}
function PayImplCard({ req }: { req: SupportRequest }) {
  const { t, language } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <DecisionCard title={t("sup_pay_hours")} icon={<CreditCard className="h-5 w-5 text-primary" />}>
      <p className="text-sm">{fill(t("sup_pay_hours_line"), { hours: req.hours_needed ?? 0, amount: fmtSar(req.hours_pay_due ?? 0, language) })}</p>
      <Button size="sm" onClick={() => setOpen(true)}>{`${t("pay_pay")} ${fmtSar(req.hours_pay_due ?? 0, language)}`}</Button>
      {open && <ApproveHoursDialog open={open} onOpenChange={setOpen} requestId={req.id} which="impl" hours={req.hours_needed ?? 0} amount={req.hours_pay_due ?? 0} />}
    </DecisionCard>
  );
}
function ResolvedCard({ req }: { req: SupportRequest }) {
  const { t } = useApp();
  return (
    <DecisionCard title={t("sup_resolved")} icon={<CheckCircle2 className="h-5 w-5 text-success" />}>
      <p className="text-sm">{fill(t("sup_resolved_line"), { who: req.assignee ?? "" })}</p>
      <div className="flex gap-2">
        <Button size="sm" onClick={async () => { await api.resolve_request(req.id, true); toast.success(t("sup_closed")); }}>{t("sup_yes_close")}</Button>
        <Button size="sm" variant="secondary" onClick={async () => { await api.resolve_request(req.id, false); toast.success(t("sup_reopened")); }}>{t("sup_no_reopen")}</Button>
      </div>
    </DecisionCard>
  );
}
function AgentReadyCard({ req }: { req: SupportRequest }) {
  const { t } = useApp();
  const navigate = useNavigate();
  return (
    <DecisionCard title={t("sup_agent_ready")} icon={<Sparkles className="h-5 w-5 text-primary" />}>
      <div className="flex items-center gap-3">
        {(req.agent_avatar || req.agent_id) && <AgentAvatar agentKey={req.agent_avatar ?? req.agent_id!} name={req.subject} size={56} />}
        <p className="text-sm">{t("sup_agent_ready_line")}</p>
      </div>
      <Button size="sm" onClick={() => navigate(req.agent_id ? `/agents/hire/${req.agent_id}` : "/agents/hire")}>{t("sup_hire_now")}</Button>
    </DecisionCard>
  );
}
function DecisionCard({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="border-primary/40">
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center gap-2 font-semibold">{icon}{title}</div>
        {children}
      </CardContent>
    </Card>
  );
}
function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex items-start justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="text-end">{v}</span></div>;
}
