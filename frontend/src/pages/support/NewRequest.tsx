import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Card, CardContent, Button, Textarea, Input, Label, Pill, cn,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Tooltip, TooltipTrigger, TooltipContent, TooltipProvider,
} from "@solvfast/ui";
import { Send, HelpCircle, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { ScheduleDialog } from "@/components/implementation/ScheduleDialog";
import { Stepper } from "@/components/purchase/Stepper";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import { useAppNames } from "@/hooks/useAppNames";
import * as api from "@/services/api";
import { loc, fmtSar } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { IMPL_RATE_SAR } from "@/lib/billing";
import { CATEGORIES, categoryOf, fieldsForType, AGENT_TYPES, PRIORITIES, PRIORITY_DOT } from "@/lib/support";
import { AgentAvatar, usePlanLabel, type ApiAgent } from "@/components/agents/parts";
import type { Loc, Priority } from "@/data/types";

const L = (s: string): Loc => ({ ar: s, en: s });
const DEFAULT_PHONE = "+966 50 123 4567";

interface Fields {
  app_id?: string; project_id?: string; version?: number;
  subject: string; what: string; what_for: string; hours_needed: number;
  session_topic: string; session_slot?: string;
  meet_via?: "online" | "phone"; phone: string;
  agent_apps: string[]; agent_approval: string; agent_reports?: string; agent_examples: string;
  change_agent_id?: string;
  priority?: Priority; attachments: string[];
}

export default function NewRequest() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const config = useConfig();
  const appName = useAppNames();
  const apps = useApi(["list_apps"], api.list_apps).data?.apps ?? [];
  const hiredAgents = useApi(["list_hired_agents"], api.list_hired_agents).data?.agents ?? [];

  const qpType = params.get("type") ?? undefined;
  const stepCtx = params.get("step") ?? undefined;
  // The type decides the category (deep links may pass a stale category) — categoryOf is authoritative.
  const category0 = qpType ? categoryOf(qpType) : (params.get("category") ?? "");

  const [category, setCategory] = useState<string>(category0);
  const [type, setType] = useState<string>(qpType ?? "");
  const [step, setStep] = useState<number>(qpType ? 2 : category0 ? 1 : 0);
  const [f, setF] = useState<Fields>({
    subject: "", what: stepCtx ? `${stepCtx}: ` : "", what_for: "", hours_needed: 8, session_topic: "",
    phone: DEFAULT_PHONE, agent_apps: [], agent_approval: "", agent_examples: "", attachments: [],
    change_agent_id: params.get("agent") ?? undefined,
    project_id: params.get("project") ?? undefined, app_id: params.get("app") ?? undefined,
    version: params.get("version") ? Number(params.get("version")) : undefined,
  });
  const [schedOpen, setSchedOpen] = useState(false);
  const [attachDraft, setAttachDraft] = useState("");

  useEffect(() => {
    if (f.project_id && f.version === undefined) { const a = apps.find((x) => x.id === f.project_id); if (a) setF((s) => ({ ...s, version: a.version })); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.project_id, apps.length]);

  if (!config) return null;

  const isAgent = AGENT_TYPES.includes(type);
  const isChangeAgent = type === "change_agent";
  const fields = type ? fieldsForType(type) : [];
  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => setF((s) => ({ ...s, [k]: v }));
  const projects = apps.filter((a) => a.origin === "sewar");
  const subscribed = apps.filter((a) => a.origin === "subscription");
  const pkg = config.support_packages.find((p) => p.key === config.current_support_package)!;

  const detailsValid = isChangeAgent
    ? !!f.change_agent_id && f.what.trim().length > 0
    : isAgent
    ? f.what.trim().length > 0 && f.agent_apps.length > 0 && f.agent_approval.trim().length > 0 && !!f.agent_reports
    : fields.every((fd) => {
      if (!fd.required) return true;
      switch (fd.kind) {
        case "app": return !!f.app_id;
        case "project": return !!f.project_id || !!stepCtx;
        case "hours": return f.hours_needed >= 1 && f.hours_needed <= 50;
        case "textarea": case "details": return fd.key === "what" ? f.what.trim().length > 0 : f.what_for.trim().length > 0;
        case "text": return f.session_topic.trim().length > 0;
        case "subject": return f.subject.trim().length > 0;
        default: return true;
      }
    });
  const sendValid = type === "extra_session" ? !!f.meet_via && (f.meet_via === "online" || f.phone.trim().length > 0) : true;

  const subject: Loc = useMemo(() => {
    const base = f.subject.trim() || f.what.trim() || f.session_topic.trim() || (type ? t(`sup_type_${type}`) : "");
    return L(base.slice(0, 80));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.subject, f.what, f.session_topic, type]);

  async function sendRequest() {
    const description = [f.what.trim(), (isAgent || isChangeAgent) ? f.agent_examples.trim() : ""].filter(Boolean).join("\n\n");
    const { id } = await api.create_request({
      subject, category, type, priority: f.priority,
      app_id: f.app_id, project_id: f.project_id, version: f.version,
      hours_needed: fields.some((x) => x.kind === "hours") ? f.hours_needed : undefined,
      session_topic: f.session_topic ? L(f.session_topic) : undefined, session_slot: f.session_slot,
      meet_via: type === "extra_session" ? f.meet_via : undefined, phone: f.meet_via === "phone" ? f.phone : undefined,
      agent_works_in: isAgent ? f.agent_apps : undefined, agent_reports_to: isAgent ? f.agent_reports : undefined,
      agent_needs_approval: isAgent && f.agent_approval.trim() ? L(f.agent_approval.trim()) : undefined,
      agent_id: isChangeAgent ? f.change_agent_id : undefined,
      what: description ? L(description) : undefined, what_for: f.what_for ? L(f.what_for) : undefined,
      attachments: f.attachments,
    });
    toast.success(fill(t("sup_sent_toast"), { id }));
    navigate(`/help/requests/${id}`);
  }

  const steps = ["sup_step_category", "sup_step_type", "sup_step_details", "sup_step_priority", "sup_step_send"];

  return (
    <div className="p-4 md:p-6 space-y-5">
      <PageHeader title={t("sup_new_request")} backTo="/help/requests" />
      <Stepper steps={steps.map((s) => ({ key: s, label: t(s) }))} current={step} />

      {/* 0 · Category */}
      {step === 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {CATEGORIES.map((c) => (
            <button key={c.key} onClick={() => { setCategory(c.key); setType(""); setStep(1); }}
              className="flex items-start gap-3 rounded-xl border border-border p-4 text-start hover:border-primary">
              <c.icon className="h-6 w-6 shrink-0 text-primary" />
              <span><span className="block font-semibold">{t(`sup_cat_${c.key}`)}</span><span className="text-sm text-muted-foreground">{t(`sup_cat_${c.key}_desc`)}</span></span>
            </button>
          ))}
        </div>
      )}

      {/* 1 · Type */}
      {step === 1 && (
        <div className="space-y-3">
          <Button variant="ghost" size="sm" onClick={() => setStep(0)}>‹ {t("sup_cat_change")}</Button>
          <div className="grid gap-3 sm:grid-cols-2">
            {CATEGORIES.find((c) => c.key === category)?.types.map((ty) => (
              <button key={ty} onClick={() => { setType(ty); setStep(2); }}
                className={`rounded-xl border p-4 text-start hover:border-primary ${type === ty ? "border-primary bg-primary/5" : "border-border"}`}>
                <span className="font-medium">{t(`sup_type_${ty}`)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2 · Details */}
      {step === 2 && type && (
        <Card><CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <button className="text-primary hover:underline" onClick={() => setStep(1)}>‹ {t("sup_type_change")}</button>
            <span>· {t(`sup_cat_${category}`)} → {t(`sup_type_${type}`)}</span>
          </div>

          {stepCtx && <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm"><span className="text-muted-foreground">{t("sup_f_step")}</span><span className="font-medium">{stepCtx}</span></div>}

          {isChangeAgent ? (
            <ChangeAgentFields f={f} set={set} agents={hiredAgents} />
          ) : isAgent ? (
            <AgentFields f={f} set={set} subscribed={subscribed.map((a) => ({ id: a.id, name: appName(a.id) }))} staff={config.staff} />
          ) : (
            fields.map((fd) => <FieldRow key={fd.key} kind={fd.kind} fieldKey={fd.key} required={fd.required} />)
          )}

          <Button disabled={!detailsValid} onClick={() => setStep(3)}>{t("sup_continue")}</Button>
        </CardContent></Card>
      )}

      {/* 3 · Priority */}
      {step === 3 && (
        <Card><CardContent className="space-y-4 p-5">
          <button className="text-sm text-primary hover:underline" onClick={() => setStep(2)}>‹ {t("sup_type_change")}</button>
          <div>
            <h2 className="font-semibold">{t("sup_choose_priority")}</h2>
            <p className="text-sm text-muted-foreground">{t("sup_priority_hint")}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {PRIORITIES.map((p) => {
              const tg = pkg.targets[p];
              const active = f.priority === p;
              return (
                <button key={p} onClick={() => set("priority", p)}
                  className={cn("rounded-xl border p-4 text-start", active ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:border-primary")}>
                  <div className="flex items-center gap-2 font-semibold"><span className={`h-2.5 w-2.5 rounded-full ${PRIORITY_DOT[p]}`} /> {t(p)}</div>
                  <p className="mt-1 text-sm text-muted-foreground">{t(`sup_prio_def_${p}`)}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{fill(t("sup_prio_targets"), { first: tg.first, resolution: tg.resolution })}</p>
                </button>
              );
            })}
          </div>
          <Button disabled={!f.priority} onClick={() => setStep(4)}>{t("sup_continue")}</Button>
        </CardContent></Card>
      )}

      {/* 4 · Send */}
      {step === 4 && (
        <Card><CardContent className="space-y-4 p-5">
          <button className="text-sm text-primary hover:underline" onClick={() => setStep(3)}>‹ {t("sup_step_priority")}</button>

          {type === "extra_session" && (
            <div className="space-y-2 rounded-xl bg-muted/40 p-3">
              <p className="text-sm font-medium">{t("sup_meet_q")}</p>
              <div className="flex gap-2">
                <Button size="sm" variant={f.meet_via === "online" ? "default" : "outline"} onClick={() => set("meet_via", "online")}>{t("sup_meet_online")}</Button>
                <Button size="sm" variant={f.meet_via === "phone" ? "default" : "outline"} onClick={() => set("meet_via", "phone")}>{t("sup_meet_phone")}</Button>
              </div>
              {f.meet_via === "phone" && <div className="space-y-1.5"><Label>{t("sup_phone")}</Label><Input value={f.phone} onChange={(e) => set("phone", e.target.value)} className="max-w-xs" /></div>}
              {f.meet_via === "online" && <p className="text-xs text-muted-foreground">{t("sup_meet_online_note")}</p>}
            </div>
          )}

          <div className="rounded-xl border border-primary/40 p-4 space-y-2">
            <div className="font-semibold">{t("sup_summary")}</div>
            <Summary label={t("sup_category")} value={t(`sup_cat_${category}`)} />
            <Summary label={t("sup_type")} value={t(`sup_type_${type}`)} />
            {f.what && <Summary label={t("sup_f_what")} value={f.what} />}
            {f.what_for && <Summary label={t("sup_f_what_for")} value={f.what_for} />}
            {fields.some((x) => x.kind === "hours") && <Summary label={t("sup_f_hours")} value={`${f.hours_needed} ${t("sup_hours_word")}`} />}
            {f.session_slot && <Summary label={t("sup_f_session_slot")} value={f.session_slot.replace("|", " · ")} />}
            {isAgent && f.agent_apps.length > 0 && <Summary label={t("sup_agent_apps")} value={f.agent_apps.map((a) => appName(a)).join(language === "ar" ? "، " : ", ")} />}
            {isChangeAgent && f.change_agent_id && <Summary label={t("sup_which_agent")} value={loc(hiredAgents.find((a) => a.id === f.change_agent_id)?.name ?? L(""), language)} />}
            {f.project_id && <Summary label={t("sup_f_project")} value={appName(f.project_id)} />}
            {f.app_id && <Summary label={t("sup_f_app")} value={appName(f.app_id)} />}
            {type === "extra_session" && f.meet_via && <Summary label={t("sup_meet_via")} value={t(f.meet_via === "online" ? "sup_meet_online" : "sup_meet_phone")} />}
            <Summary label={t("sup_priority")} value={t(f.priority!)} />
            <div className="flex gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={() => setStep(2)}>{t("sup_edit")}</Button>
              <Button size="sm" disabled={!sendValid} onClick={sendRequest}><Send className="h-4 w-4" /> {t("sup_send_request")}</Button>
            </div>
          </div>
        </CardContent></Card>
      )}

      {schedOpen && <ScheduleDialog open={schedOpen} onOpenChange={setSchedOpen} onPick={(day, slot) => set("session_slot", `${day}|${slot}`)} />}
    </div>
  );

  function FieldRow({ kind, fieldKey, required }: { kind: string; fieldKey: string; required?: boolean }) {
    const label = <span className="flex items-center gap-1"><Label>{t(`sup_f_${fieldKey}`)}{required ? " *" : ""}</Label>
      <TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button"><HelpCircle className="h-3.5 w-3.5 text-muted-foreground" /></button></TooltipTrigger><TooltipContent>{t(`sup_tip_${fieldKey}`)}</TooltipContent></Tooltip></TooltipProvider></span>;
    switch (kind) {
      case "app":
      case "project": {
        const list = kind === "project" ? projects : apps;
        const val = kind === "project" ? f.project_id : f.app_id;
        return <div className="space-y-1.5">{label}
          <Select value={val ?? ""} onValueChange={(v) => kind === "project" ? set("project_id", v) : set("app_id", v)}>
            <SelectTrigger><SelectValue placeholder={t("sup_pick")} /></SelectTrigger>
            <SelectContent>{list.map((a) => <SelectItem key={a.id} value={a.id}>{loc(a.name, language)}{a.version > 0 ? ` · v${a.version}` : ""}</SelectItem>)}</SelectContent>
          </Select></div>;
      }
      case "version":
        return f.version !== undefined ? <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm"><span className="text-muted-foreground">{t("sup_f_version")}</span><span className="font-medium">v{f.version}</span></div> : null;
      case "textarea":
      case "details":
        return <div className="space-y-1.5">{label}<Textarea rows={3} value={fieldKey === "what" ? f.what : f.what_for} onChange={(e) => fieldKey === "what" ? set("what", e.target.value) : set("what_for", e.target.value)} /></div>;
      case "subject":
        return <div className="space-y-1.5">{label}<Input value={f.subject} onChange={(e) => set("subject", e.target.value)} /></div>;
      case "text":
        return <div className="space-y-1.5">{label}<Input value={f.session_topic} onChange={(e) => set("session_topic", e.target.value)} /></div>;
      case "hours":
        return <div className="space-y-1.5">{label}<Input type="number" min={1} max={50} value={f.hours_needed} onChange={(e) => set("hours_needed", Math.min(50, Math.max(1, Number(e.target.value) || 1)))} className="w-32" />
          <p className="text-sm text-muted-foreground">{fill(t("sup_hours_cost"), { hours: f.hours_needed, amount: fmtSar(f.hours_needed * IMPL_RATE_SAR, language) })}</p></div>;
      case "schedule":
        return <div className="space-y-1.5">{label}<div className="flex items-center gap-2"><Button variant="secondary" size="sm" onClick={() => setSchedOpen(true)}>{t("sup_choose_time")}</Button>{f.session_slot && <span className="text-sm">{f.session_slot.replace("|", " · ")}</span>}</div></div>;
      case "upload":
        return <div className="space-y-1.5">{label}
          <div className="flex flex-wrap items-center gap-2">
            <Input value={attachDraft} onChange={(e) => setAttachDraft(e.target.value)} placeholder={t("sup_attach_placeholder")} className="max-w-[220px]" />
            <Button variant="secondary" size="sm" onClick={() => { if (attachDraft.trim()) { set("attachments", [...f.attachments, attachDraft.trim()]); setAttachDraft(""); } }}><Paperclip className="h-4 w-4" /> {t("sup_attach")}</Button>
            {f.attachments.map((a) => <Pill key={a} className="bg-muted text-muted-foreground">{a}</Pill>)}
          </div></div>;
      default: return null;
    }
  }
}

/** "A new custom agent" Details — the Senaiy requirements questions (R4 §2.4). */
function AgentFields({ f, set, subscribed, staff }: {
  f: Fields; set: <K extends keyof Fields>(k: K, v: Fields[K]) => void;
  subscribed: { id: string; name: string }[]; staff: { id: string; name: string; title: string }[];
}) {
  const { t } = useApp();
  const toggle = (id: string) => set("agent_apps", f.agent_apps.includes(id) ? f.agent_apps.filter((x) => x !== id) : [...f.agent_apps, id]);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5"><Label>{t("ag_q_what")} *</Label><Textarea rows={3} value={f.what} onChange={(e) => set("what", e.target.value)} /></div>
      <div className="space-y-1.5"><Label>{t("ag_q_apps")} *</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {subscribed.map((a) => (
            <button key={a.id} type="button" onClick={() => toggle(a.id)}
              className={cn("rounded-xl border p-3 text-start text-sm", f.agent_apps.includes(a.id) ? "border-primary bg-primary/10" : "border-border hover:bg-muted/50")}>{a.name}</button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5"><Label>{t("ag_q_approval")} *</Label><Textarea rows={2} value={f.agent_approval} onChange={(e) => set("agent_approval", e.target.value)} /></div>
      <div className="space-y-1.5"><Label>{t("ag_q_reports")} *</Label>
        <div className="space-y-2">
          {staff.map((s) => (
            <button key={s.id} type="button" onClick={() => set("agent_reports", s.id)}
              className={cn("w-full rounded-xl border p-3 text-start", f.agent_reports === s.id ? "border-primary bg-primary/10" : "border-border hover:bg-muted/50")}>
              <div className="font-medium">{s.name}</div><div className="text-sm text-muted-foreground">{s.title}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5"><Label>{t("ag_q_examples")}</Label><Textarea rows={2} value={f.agent_examples} onChange={(e) => set("agent_examples", e.target.value)} /></div>
    </div>
  );
}

/** "Change one of my agents" Details — pick the agent (hired only), say what should change (S6 §2.4). */
function ChangeAgentFields({ f, set, agents }: { f: Fields; set: <K extends keyof Fields>(k: K, v: Fields[K]) => void; agents: ApiAgent[] }) {
  const { t, language } = useApp();
  const planLabel = usePlanLabel();
  return (
    <div className="space-y-4">
      <div className="space-y-1.5"><Label>{t("sup_which_agent")} *</Label>
        <div className="space-y-2">
          {agents.map((a) => (
            <button key={a.id} type="button" onClick={() => set("change_agent_id", a.id)}
              className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-start", f.change_agent_id === a.id ? "border-primary bg-primary/10" : "border-border hover:bg-muted/50")}>
              <AgentAvatar agentKey={a.id} name={a.name} size={32} />
              <span className="min-w-0"><span className="block truncate font-medium">{loc(a.name, language)}</span><span className="text-xs text-muted-foreground">{planLabel(a.hired_plan_key)}</span></span>
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5"><Label>{t("sup_what_change")} *</Label><Textarea rows={3} value={f.what} onChange={(e) => set("what", e.target.value)} /></div>
      <div className="space-y-1.5"><Label>{t("ag_q_examples")}</Label><Textarea rows={2} value={f.agent_examples} onChange={(e) => set("agent_examples", e.target.value)} /></div>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return <div className="flex items-start justify-between gap-4 text-sm"><span className="text-muted-foreground">{label}</span><span className="text-end">{value}</span></div>;
}
