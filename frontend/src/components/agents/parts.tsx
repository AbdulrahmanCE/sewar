import { Card, CardContent, Pill, cn } from "@solvfast/ui";
import { FileText } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useAppNames } from "@/hooks/useAppNames";
import { loc, fmtSar, fmtNum } from "@/lib/format";
import { agentAvatar } from "@/lib/agents";
import { appIdLogo } from "@/lib/logos";
import { StatusChip } from "@/components/StatusChip";
import type { Agent, Loc } from "@/data/types";

/** Agent object as returned by the mock API (hydrated agent + plans/allowance extras). */
export type AgentPlan = { key: string; price: number; allowance: number };
export type ApiAgent = Agent & {
  plan_price?: number;
  credits_allowance?: number;
  plans?: AgentPlan[];
  renews_on?: string;
};

/** Localized plan labels (keys like ag_plan_on_call). Mode was removed in R6 §2. */
export function usePlanLabel() {
  const { t } = useApp();
  return (key: string | undefined) => (key ? t(`ag_plan_${key}`) : "");
}

/** The agent's illustrated avatar (R6 §3) — the PNG shown object-contain (never cropped), no background by default.
 * Pass `tint` to add the soft brand-tinted circle behind it. */
export function AgentAvatar({ agentKey, name, size = 56, tint = false }: { agentKey: string; name: Loc; size?: number; tint?: boolean; bare?: boolean }) {
  const { language } = useApp();
  const src = agentAvatar(agentKey);
  return (
    <span className={`inline-grid shrink-0 place-items-center ${tint ? "rounded-full bg-primary/10" : ""}`} style={{ width: size, height: size }}>
      {src && <img src={src} alt={loc(name, language)} className="h-full w-full object-contain" />}
    </span>
  );
}

export function PlanChip({ planKey }: { planKey: string | undefined }) {
  const label = usePlanLabel()(planKey);
  if (!label) return null;
  return <Pill className="bg-muted text-muted-foreground">{label}</Pill>;
}

/** App chips for an agent's `works_in`, each with the app's logo (R6 §1) + its name. */
export function WorksInChips({ ids }: { ids: string[] }) {
  const appName = useAppNames();
  return (
    <div className="flex flex-wrap gap-1.5">
      {ids.map((id) => {
        const logo = appIdLogo(id);
        return (
          <Pill key={id} className="gap-1.5 bg-secondary text-secondary-foreground">
            {logo && <img src={logo} alt="" className="h-4 w-4 rounded-sm object-contain" />}
            {appName(id)}
          </Pill>
        );
      })}
    </div>
  );
}

/**
 * Thin credits bar. Accent fill up to 90%; the 90–100% band is Flame Orange (#FE4E18, the brand's flame — a
 * presentation colour, there is no semantic token for it). Note: in dark mode `primary` IS flame, so the base
 * fill uses `bg-primary` and the overflow band is explicitly flame for a clear warning in both themes.
 */
export function CreditsBar({ used, allowance }: { used: number; allowance: number }) {
  const pct = allowance > 0 ? Math.min(100, Math.max(0, (used / allowance) * 100)) : 0;
  const base = Math.min(pct, 90);
  const over = Math.max(0, pct - 90);
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="flex h-full">
        <div className="h-full bg-primary" style={{ width: `${base}%` }} />
        {over > 0 && <div className="h-full bg-[#FE4E18] dark:bg-destructive" style={{ width: `${over}%` }} />}
      </div>
    </div>
  );
}

/** Plan option cards (shared by the hire page and Change-plan). */
export function PlanOptionCards({
  plans,
  selected,
  onSelect,
  currentKey,
}: {
  plans: AgentPlan[];
  selected?: string;
  onSelect: (key: string) => void;
  currentKey?: string;
}) {
  const { t, language } = useApp();
  const planLabel = usePlanLabel();
  return (
    <div className="space-y-2">
      {plans.map((p) => {
        const active = selected === p.key;
        return (
          <button
            type="button"
            key={p.key}
            onClick={() => onSelect(p.key)}
            aria-pressed={active}
            className={cn(
              "w-full rounded-xl border p-3 text-start transition-colors",
              active ? "border-primary bg-primary/10" : "border-border hover:bg-muted/50",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{planLabel(p.key)}</span>
              {p.key === currentKey && <Pill className="bg-muted text-muted-foreground text-xs">{t("ag_your_plan")}</Pill>}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">{fmtSar(p.price, language)} {t("per_month")}</div>
            <div className="text-sm text-muted-foreground">{fmtNum(p.allowance, language)} {t("ag_credits")} {t("per_month")}</div>
          </button>
        );
      })}
    </div>
  );
}

function Tile({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="text-xs text-muted-foreground">{k}</div>
      <div className="mt-0.5 text-sm font-medium">{v}</div>
    </div>
  );
}

/** Configuration + Instructions + Functions·Skills·Files — identical on the hire page (D) and agent page (C). */
export function AgentSections({ agent }: { agent: ApiAgent }) {
  const { t, language } = useApp();
  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-4 p-5">
          <h2 className="text-lg font-semibold">{t("ag_configuration")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Tile k={t("ag_provider")} v={agent.provider} />
            <Tile k={t("ag_model")} v={agent.model} />
            <Tile k={t("ag_creativity")} v={loc(agent.creativity, language)} />
            <Tile k={t("ag_rate_limit")} v={loc(agent.rate_limit, language)} />
          </div>
          <div>
            <div className="text-xs text-muted-foreground">{t("ag_character")}</div>
            <p className="mt-1 text-sm">{loc(agent.character, language)}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">{t("ag_instructions")}</h2>
            <Pill className="bg-muted text-muted-foreground">
              {agent.instructions_kind === "dynamic" ? t("ag_dynamic") : t("ag_static")}
            </Pill>
          </div>
          <ol className="list-decimal space-y-1.5 ps-5 text-sm">
            {agent.instructions.map((ins, i) => (
              <li key={i}>{loc(ins, language)}</li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        <ChipCard title={t("ag_functions")} items={agent.functions.map((f) => loc(f, language))} />
        <ChipCard title={t("ag_skills")} items={agent.skills.map((s) => loc(s, language))} />
        <Card>
          <CardContent className="space-y-3 p-5">
            <h3 className="font-semibold">{t("ag_files")}</h3>
            <ul className="space-y-1.5 text-sm">
              {agent.files.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" /> <span className="font-mono text-xs">{f}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ChipCard({ title, items }: { title: string; items: string[] }) {
  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <h3 className="font-semibold">{title}</h3>
        <div className="flex flex-wrap gap-1.5">
          {items.map((it, i) => (
            <Pill key={i} className="bg-secondary text-secondary-foreground">{it}</Pill>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/** Full-width header card (agent page C). */
export function AgentHeaderCard({
  agent,
  showPlan,
  showStatus,
  avatarSize = 56,
  actions,
}: {
  agent: ApiAgent;
  showPlan?: boolean;
  showStatus?: boolean;
  avatarSize?: number;
  actions?: React.ReactNode;
}) {
  const { t, language } = useApp();
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
        <AgentAvatar agentKey={agent.id} name={agent.name} size={avatarSize} />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div>
              <h2 className="text-xl font-semibold">{loc(agent.name, language)}</h2>
              {agent.core_name && <div className="text-xs text-muted-foreground">{loc(agent.core_name, language)}</div>}
            </div>
            {showPlan && <PlanChip planKey={agent.hired_plan_key} />}
            {showStatus && agent.status && <StatusChip lifecycle="hired_agent" value={agent.status} />}
            {showStatus && agent.status === "leaving" && agent.leaving_on && (
              <span className="text-sm text-muted-foreground">{t("ag_leaving_on")} {agent.leaving_on}</span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{loc(agent.desc, language)}</p>
          <div className="pt-1">
            <div className="mb-1 text-xs text-muted-foreground">{t("ag_works_in")}</div>
            <WorksInChips ids={agent.works_in} />
          </div>
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </CardContent>
    </Card>
  );
}
