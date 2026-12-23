import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Input, Textarea, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Label, Switch } from "@solvfast/ui";
import { PageHeader } from "@/components/layouts/PageHeader";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import * as api from "@/services/api";
import * as sapi from "@/services/startApi";
import { loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { resetStore, getMode, setMode, type WorkspaceMode } from "@/lib/store";
import { presenterShortcutsOn, setPresenterShortcuts } from "@/lib/presenter";
import { useAuth, setDemoTwoFactor } from "@/contexts/AuthContext";
import { queryClient } from "@/lib/queryClient";
import { IMPL_PLAN } from "@/lib/implementation/plan";

/**
 * Prototype controls (R1 §3) — the people OUTSIDE the client (expert, support, Senaiy, implementation engineer,
 * system) act here, so their actions can be demonstrated without ever being pre-filled on the client's screens.
 * Opened from the avatar menu, not the sidebar. Each action states what it changes and runs on Run.
 */
export default function PrototypeControls() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const config = useConfig();
  const reviews = useApi(["list_reviews"], api.list_reviews).data?.reviews ?? [];
  const requests = useApi(["list_requests"], api.list_requests).data?.requests ?? [];
  const openReqs = requests.filter((r) => r.status !== "closed");
  const expertReqs = openReqs.filter((r) => r.category === "projects_sewar");
  const implHoursReqs = openReqs.filter((r) => r.type === "impl_hours" && r.hours_pay_due === undefined && r.status !== "resolved");
  const agentReqs = openReqs.filter((r) => r.type === "new_custom_agent" && !r.agent_ready);

  const inReview = reviews.filter((r) => r.status === "in_review" || r.status === "submitted");
  const implSteps = useApi(["get_implementation_steps"], api.get_implementation_steps).data?.steps ?? [];
  const withTeam = implSteps.filter((s) => s.status === "with_team");
  if (!config) return null;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={t("pc_title")} subtitle={t("pc_subtitle")} />

      {/* Workspace data (O14) — switch the portal between the full demo and the onboarding client */}
      <Actor title={t("pc_workspace_data")}>
        <WorkspaceDataControl />
      </Actor>

      {/* Sewar expert */}
      <Actor title={t("pc_expert")}>
        <ReviewAction label={t("pc_approve_review")} reviews={inReview} onRun={async (id) => { await api.simulate_review_decision(id, "approve"); toast.success(t("pc_done")); }} />
        <ReviewAction label={t("pc_request_changes")} reviews={inReview} withComment onRun={async (id, comment) => { await api.simulate_review_decision(id, "request_changes", comment); toast.success(t("pc_done")); }} />
      </Actor>

      {/* SolvFast support team */}
      <Actor title={t("pc_support")}>
        <SetStatus requests={openReqs} />
        <SupportHours label={t("pc_send_estimate")} requests={expertReqs} defaultHours="6" onRun={async (id, h) => { await api.pc_send_estimate(id, h); toast.success(t("pc_done")); }} />
        <SupportHours label={t("pc_ask_more_hours")} requests={expertReqs} defaultHours="2" onRun={async (id, h) => { await api.pc_ask_more_hours(id, h); toast.success(t("pc_done")); }} />
        <ReqAction label={t("pc_approve_impl_hours")} requests={implHoursReqs} onRun={async (id) => { await api.pc_approve_impl_hours(id); toast.success(t("pc_done")); }} />
        <ReqAction label={t("pc_resolve_request")} requests={openReqs} onRun={async (id) => { await api.pc_resolve_request(id); toast.success(t("pc_done")); }} />
      </Actor>

      {/* Senaiy team */}
      <Actor title={t("pc_senaiy")}>
        <ReqAction label={t("pc_agent_ready")} requests={agentReqs} onRun={async (id) => { await api.pc_agent_ready(id); toast.success(t("pc_done")); }} />
      </Actor>

      {/* Implementation engineer */}
      <Actor title={t("pc_impl_eng")}>
        {withTeam.length === 0
          ? <p className="text-sm text-muted-foreground">{t("pc_no_with_team")}</p>
          : withTeam.map((s) => <SimpleRun key={s.key} label={fill(t("pc_mark_config_done"), { name: loc(s.name, language) })} onRun={async () => { await api.mark_impl_configuration_done(s.key); toast.success(t("pc_done")); }} />)}
        <SimpleRun label={t("pc_credit_60")} onRun={async () => { await api.pc_set_credit(60); toast.success(t("pc_done")); }} />
        <SimpleRun label={t("pc_credit_18")} onRun={async () => { await api.pc_set_credit(18); toast.success(t("pc_done")); }} />
        <SimpleRun label={t("pc_credit_0")} onRun={async () => { await api.pc_set_credit(0); toast.success(t("pc_done")); }} />
        <ImplJump />
        <SimpleRun label={t("pc_impl_complete_all")} onRun={async () => { await api.pc_impl_complete_all(); toast.success(t("pc_done")); }} />
        <SimpleRun label={t("pc_impl_approve")} onRun={async () => { await api.pc_impl_review_decision("approve"); toast.success(t("pc_done")); }} />
        <ImplRequestChanges />
        <SimpleRun label={t("pc_impl_reset_review")} onRun={async () => { await api.pc_impl_review_decision("reset"); toast.success(t("pc_done")); }} />
        <SimpleRun label={t("pc_impl_reset")} onRun={async () => { await api.pc_impl_reset(); toast.success(t("pc_done")); }} />
      </Actor>

      {/* System */}
      <Actor title={t("pc_system")}>
        <SimpleRun label={t("pc_daily_backup")} onRun={async () => { await api.run_daily_backup(); toast.success(t("pc_done")); }} />
      </Actor>

      {/* Demo */}
      <Actor title={t("pc_demo")}>
        <SimpleRun label={fill(t("pc_fill_rihlat"), { n: 1 })} onRun={async () => { await sapi.start_fill_rihlat(1); toast.success(t("pc_done")); }} />
        <SimpleRun label={fill(t("pc_fill_rihlat"), { n: 2 })} onRun={async () => { await sapi.start_fill_rihlat(2); toast.success(t("pc_done")); }} />
        <SimpleRun label={t("pc_show_code")} onRun={async () => { toast.success(fill(t("pc_code_is"), { code: sapi.START_VERIFY_CODE })); }} />
        <SimpleRun label={t("pc_restart_journey")} onRun={async () => { await sapi.start_reset(); resetStore(); navigate("/"); }} />
        <SimpleRun label={t("pc_skip_workspace")} onRun={async () => { resetStore(); navigate("/overview"); }} />
        <SimpleRun label={t("pc_reset")} tone="destructive" onRun={async () => { resetStore(); toast.success(t("pc_reset_done")); }} />
        <PresenterToggle />
        <TwoFactorToggle />
        <SimpleRun label={t("pc_expire_session")} onRun={async () => { logout(); navigate("/session-expired?returnTo=/overview"); }} />
        <SimpleRun label={t("pc_open_expired_invite")} onRun={async () => { navigate("/invite/expired"); }} />
      </Actor>
    </div>
  );

  function TwoFactorToggle() {
    const [on, setOn] = useState(false);
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-2.5">
        <div className="min-w-0"><div className="text-sm font-medium">{t("pc_two_factor")}</div><div className="text-xs text-muted-foreground">{t("pc_two_factor_hint")}</div></div>
        <Switch checked={on} onCheckedChange={(v) => { setDemoTwoFactor(!!v); void api.set_security({ two_factor: !!v }); setOn(!!v); }} aria-label={t("pc_two_factor")} />
      </div>
    );
  }

  function PresenterToggle() {
    const [on, setOn] = useState(presenterShortcutsOn());
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-2.5">
        <div className="min-w-0"><div className="text-sm font-medium">{t("pc_presenter")}</div><div className="text-xs text-muted-foreground">{t("pc_presenter_hint")}</div></div>
        <Switch checked={on} onCheckedChange={(v) => { setPresenterShortcuts(!!v); setOn(!!v); }} aria-label={t("pc_presenter")} />
      </div>
    );
  }

  function ImplJump() {
    const [appKey, setAppKey] = useState(IMPL_PLAN[0].key);
    const app = IMPL_PLAN.find((a) => a.key === appKey)!;
    const [mod, setMod] = useState(app.steps[0].key);
    return (
      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border p-2">
        <div className="space-y-1"><Label className="text-xs">{t("pc_impl_jump")}</Label>
          <Select value={appKey} onValueChange={(v) => { setAppKey(v); setMod(IMPL_PLAN.find((a) => a.key === v)!.steps[0].key); }}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>{IMPL_PLAN.map((a) => <SelectItem key={a.key} value={a.key}>{loc(a.name, language)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Select value={mod} onValueChange={setMod}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>{app.steps.map((s) => <SelectItem key={s.key} value={s.key}>{loc(s.label, language)}</SelectItem>)}</SelectContent>
        </Select>
        <Button size="sm" onClick={async () => { await api.pc_impl_jump(appKey, mod); navigate(`/system/apps/senaiy-implementation/work/${appKey}/${mod}`); }}>{t("pc_run")}</Button>
      </div>
    );
  }

  function ImplRequestChanges() {
    const [appKey, setAppKey] = useState(IMPL_PLAN[0].key);
    const app = IMPL_PLAN.find((a) => a.key === appKey)!;
    const [mod, setMod] = useState(app.steps[0].key);
    const [note, setNote] = useState("");
    return (
      <div className="space-y-2 rounded-lg border border-border p-3">
        <Label>{t("pc_impl_request_changes")}</Label>
        <div className="flex flex-wrap gap-2">
          <Select value={appKey} onValueChange={(v) => { setAppKey(v); setMod(IMPL_PLAN.find((a) => a.key === v)!.steps[0].key); }}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>{IMPL_PLAN.map((a) => <SelectItem key={a.key} value={a.key}>{loc(a.name, language)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={mod} onValueChange={setMod}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>{app.steps.map((s) => <SelectItem key={s.key} value={s.key}>{loc(s.label, language)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder={t("pc_impl_note")} />
        <Button size="sm" disabled={!note.trim()} onClick={async () => { await api.pc_impl_review_decision("request_changes", [{ module: `${appKey}:${mod}`, note: note.trim() }]); toast.success(t("pc_done")); }}>{t("pc_run")}</Button>
      </div>
    );
  }

  function SetStatus({ requests }: { requests: { id: string; subject: { ar: string; en: string } }[] }) {
    const [id, setId] = useState("");
    const [status, setStatus] = useState("in_progress");
    const [assignee, setAssignee] = useState("");
    const STATUSES = ["in_progress", "waiting_for_you", "resolved"];
    return (
      <div className="space-y-2 rounded-lg border border-border p-3">
        <Label>{t("pc_set_status")}</Label>
        <Select value={id} onValueChange={setId}><SelectTrigger><SelectValue placeholder={t("pc_pick_request")} /></SelectTrigger><SelectContent>{requests.map((e) => <SelectItem key={e.id} value={e.id}>{e.id} · {loc(e.subject, language)}</SelectItem>)}</SelectContent></Select>
        <Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{loc(config!.lifecycles.support_request.find((x) => x.key === s)!.label, language)}</SelectItem>)}</SelectContent></Select>
        <Input value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder={t("pc_assignee")} />
        <Button size="sm" disabled={!id} onClick={async () => { await api.pc_set_status(id, status, assignee.trim() || undefined); toast.success(t("pc_done")); }}>{t("pc_run")}</Button>
      </div>
    );
  }

  function SupportHours({ label, requests, defaultHours, onRun }: { label: string; requests: { id: string; subject: { ar: string; en: string } }[]; defaultHours: string; onRun: (id: string, hours: number) => Promise<void> }) {
    const [id, setId] = useState("");
    const [hours, setHours] = useState(defaultHours);
    return (
      <div className="space-y-2 rounded-lg border border-border p-3">
        <Label>{label}</Label>
        <Select value={id} onValueChange={setId}><SelectTrigger><SelectValue placeholder={t("pc_pick_request")} /></SelectTrigger><SelectContent>{requests.map((e) => <SelectItem key={e.id} value={e.id}>{e.id} · {loc(e.subject, language)}</SelectItem>)}</SelectContent></Select>
        <Input value={hours} onChange={(e) => setHours(e.target.value)} type="number" min={1} />
        <Button size="sm" disabled={!id} onClick={() => onRun(id, Math.max(1, Number(hours) || 1))}>{t("pc_run")}</Button>
      </div>
    );
  }

  function ReqAction({ label, requests, onRun }: { label: string; requests: { id: string; subject: { ar: string; en: string } }[]; onRun: (id: string) => Promise<void> }) {
    const [id, setId] = useState("");
    return (
      <div className="space-y-2 rounded-lg border border-border p-3">
        <Label>{label}</Label>
        <Select value={id} onValueChange={setId}><SelectTrigger><SelectValue placeholder={t("pc_pick_request")} /></SelectTrigger><SelectContent>{requests.map((e) => <SelectItem key={e.id} value={e.id}>{e.id} · {loc(e.subject, language)}</SelectItem>)}</SelectContent></Select>
        <Button size="sm" disabled={!id} onClick={() => onRun(id)}>{t("pc_run")}</Button>
      </div>
    );
  }
}

function Actor({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <h2 className="text-[16px] font-bold">{title}</h2>
        <div className="grid gap-3 md:grid-cols-2">{children}</div>
      </CardContent>
    </Card>
  );
}

function SimpleRun({ label, tone, onRun }: { label: string; tone?: "destructive"; onRun: () => Promise<void> }) {
  const { t } = useApp();
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-border p-3">
      <span className="text-sm">{label}</span>
      <Button size="sm" variant={tone === "destructive" ? "outline" : "default"} className={tone === "destructive" ? "text-destructive" : ""} onClick={onRun}>{t("pc_run")}</Button>
    </div>
  );
}

/** O14 — switch the portal's "Workspace data" between the full Rihlat demo and the onboarding-created client. */
function WorkspaceDataControl() {
  const { t } = useApp();
  const navigate = useNavigate();
  const [m, setM] = useState<WorkspaceMode>(getMode());
  const apply = (next: WorkspaceMode) => {
    setM(next);
    setMode(next);
    queryClient.invalidateQueries(); // reload every page from the newly active snapshot
    toast.success(next === "demo" ? t("pc_wd_demo_on") : t("pc_wd_client_on"));
    navigate("/overview");
  };
  return (
    <div className="space-y-2 rounded-lg border border-border p-3 md:col-span-2">
      <Label>{t("pc_wd_label")}</Label>
      <Select value={m} onValueChange={(v) => apply(v as WorkspaceMode)}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="demo">{t("pc_wd_demo")}</SelectItem>
          <SelectItem value="new_client">{t("pc_wd_client")}</SelectItem>
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">{t("pc_wd_hint")}</p>
    </div>
  );
}

function ReviewAction({ label, reviews, withComment, onRun }: { label: string; reviews: { id: string; summary: { ar: string; en: string } }[]; withComment?: boolean; onRun: (id: string, comment?: string) => Promise<void> }) {
  const { t, language } = useApp();
  const [id, setId] = useState("");
  const [comment, setComment] = useState("");
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <Label>{label}</Label>
      <Select value={id} onValueChange={setId}><SelectTrigger><SelectValue placeholder={t("pc_pick_project")} /></SelectTrigger><SelectContent>{reviews.map((r) => <SelectItem key={r.id} value={r.id}>{loc(r.summary, language)}</SelectItem>)}</SelectContent></Select>
      {withComment && <Textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder={t("pc_comment")} />}
      <Button size="sm" disabled={!id || (withComment && !comment.trim())} onClick={() => onRun(id, comment.trim() || undefined)}>{t("pc_run")}</Button>
    </div>
  );
}

