/** Shared helpers for the implementation workspace (I4). */
import {
  LayoutGrid, Network, Building2, Briefcase, Award, ShieldCheck, IdCard, KeyRound, Users, UsersRound,
  UserCog, GitFork, ListChecks, Calendar, Radio, Cable, Bell, UserPlus, Workflow, BookOpen, ClipboardList,
  Timer, RefreshCw, Route, Contact, Handshake, Activity, Scale, BadgePercent, FileText, FileStack, Settings,
  Tag, Ticket, ShoppingCart, MessageCircle, MessageSquare, Zap, Circle, type LucideIcon,
} from "lucide-react";
import type { ImplState } from "@/data/types";
import { planApp, planStep, type AppDef, type ModuleStep } from "@/lib/implementation/plan";

export const ICONS: Record<string, LucideIcon> = {
  LayoutGrid, Network, Building2, Briefcase, Award, ShieldCheck, IdCard, KeyRound, Users, UsersRound,
  UserCog, GitFork, ListChecks, Calendar, Radio, Cable, Bell, UserPlus, Workflow, BookOpen, ClipboardList,
  Timer, RefreshCw, Route, Contact, Handshake, Activity, Scale, BadgePercent, FileText, FileStack, Settings,
  Tag, Ticket, ShoppingCart, MessageCircle, MessageSquare, Zap,
};
export const icon = (name: string): LucideIcon => ICONS[name] ?? Circle;

export type ModStatus = "done" | "skipped" | "current" | "not_started";
export const implKey = (app: string, module: string) => `${app}:${module}`;

/** A step's status for its badge in the sidebar and dashboard. */
export function moduleStatus(impl: ImplState, appKey: string, stepKey: string): ModStatus {
  const k = implKey(appKey, stepKey);
  if (impl.done.includes(k)) return "done";
  if (impl.skipped.includes(k)) return "skipped";
  if (impl.current_app === appKey && impl.current_module === stepKey) return "current";
  return "not_started";
}

/** Which step (if any) a sidebar entry carries the status icon for; aggregates when several steps map to it. */
export function sidebarStepStatus(impl: ImplState, app: AppDef, sidebarKey: string): ModStatus | null {
  const steps = app.steps.filter((s) => s.sidebar_key === sidebarKey);
  if (steps.length === 0) return null;
  const sts = steps.map((s) => moduleStatus(impl, app.key, s.key));
  if (sts.includes("current")) return "current";
  if (sts.every((s) => s === "done")) return "done";
  if (sts.every((s) => s === "done" || s === "skipped")) return "skipped";
  return "not_started";
}

/** The primary step shown when a sidebar entry is opened (first not-done, else first). */
export function sidebarPrimaryStep(impl: ImplState, app: AppDef, sidebarKey: string): ModuleStep | undefined {
  const steps = app.steps.filter((s) => s.sidebar_key === sidebarKey);
  return steps.find((s) => moduleStatus(impl, app.key, s.key) !== "done") ?? steps[0];
}

/** Per-app progress: how many steps are done / total. */
export function appProgress(impl: ImplState, app: AppDef) {
  const total = app.steps.length;
  const done = app.steps.filter((s) => {
    const st = moduleStatus(impl, app.key, s.key);
    return st === "done" || st === "skipped";
  }).length;
  return { done, total };
}
export function appStatus(impl: ImplState, app: AppDef): "done" | "in_progress" | "not_started" {
  const { done, total } = appProgress(impl, app);
  if (done >= total) return "done";
  if (done > 0 || impl.current_app === app.key) return "in_progress";
  return "not_started";
}

export { planApp, planStep };
