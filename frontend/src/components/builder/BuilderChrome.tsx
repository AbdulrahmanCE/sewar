import { useState } from "react";
import { Popover, PopoverTrigger, PopoverContent, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, cn } from "@solvfast/ui";
import { Check, ChevronDown, Lock } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { BUILDER_AGENTS, STAGE_LEAD, stageLead, fixerFromStage, type BuilderAgent } from "@/lib/builderAgents";

/** A builder agent's picture (B11 revision) — the PNG as-is, transparent, no circle/background/border, fit with
 *  object-contain. `grey` greys it out (locked rows); `working` pulses it. */
export function BuilderAvatar({ agent, size = 28, grey, working, className }: {
  agent: BuilderAgent; size?: number; grey?: boolean; working?: boolean; className?: string;
}) {
  return (
    <img src={agent.img} alt="" className={cn("shrink-0 object-contain", grey && "opacity-45 grayscale", working && "animate-pulse", className)} style={{ width: size, height: size }} />
  );
}

/** The stage path (B11 revision) — one row, one line, every stage always labelled. Done = teal ✓ + label;
 *  current = glass pill with the agent picture + "N · Label"; upcoming = grey number + label. The agent picture
 *  shows on the current stage only. Lines: solid teal up to the current stage, dashed grey after. */
export function StagePath({ stageKeys, stage, onOpenStage }: { stageKeys: string[]; stage: number; onOpenStage: (k: string) => void }) {
  const { t, language } = useApp();
  return (
    <TooltipProvider>
      <div className="mx-auto hidden min-w-0 items-center lg:flex">
        {stageKeys.map((k, i) => {
          const n = i + 1;
          const st = stage > n || stage >= 8 ? "done" : n === stage ? "current" : "future";
          const agent = stageLead(k);
          const tip = fill(t("bp_stage_tip"), { n, stage: t(k), name: loc(agent.name, language), role: loc(agent.role, language) });
          return (
            <div key={k} className="flex items-center">
              <Tooltip><TooltipTrigger asChild>
                {st === "current" ? (
                  <button onClick={() => onOpenStage(k)} className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-primary bg-card/80 px-2 shadow-sm backdrop-blur">
                    <BuilderAvatar agent={agent} size={28} />
                    <span className="whitespace-nowrap text-[13px] font-semibold">{n} · {t(k)}</span>
                  </button>
                ) : st === "done" ? (
                  <button onClick={() => onOpenStage(k)} className="flex shrink-0 items-center gap-1.5 hover:underline">
                    <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-success text-white"><Check className="h-3 w-3" /></span>
                    <span className="whitespace-nowrap text-[13px] text-foreground/70">{t(k)}</span>
                  </button>
                ) : (
                  <span className="flex shrink-0 cursor-default items-center gap-1.5">
                    <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">{n}</span>
                    <span className="whitespace-nowrap text-[13px] text-muted-foreground/45">{t(k)}</span>
                  </span>
                )}
              </TooltipTrigger><TooltipContent>{tip}</TooltipContent></Tooltip>
              {i < stageKeys.length - 1 && (i < stage - 1
                ? <span className="mx-1 h-0.5 w-3 rounded bg-success" />
                : <span className="mx-1 w-3 border-t border-dashed border-muted-foreground/40" />)}
            </div>
          );
        })}
      </div>
    </TooltipProvider>
  );
}

/** The agent chip + picker (B11 §2) — the chip shows who the next message goes to; the popover is grouped into
 *  Working now · Earlier stages · Coming up (locked). */
export function AgentPicker({ stageKeys, stage, selected, onSelect }: {
  stageKeys: string[]; stage: number; selected: string; onSelect: (agentId: string) => void;
}) {
  const { t, language } = useApp();
  const [open, setOpen] = useState(false);
  const curKey = stageKeys[Math.min(stage, stageKeys.length) - 1];
  const sel = BUILDER_AGENTS[selected] ?? stageLead(curKey);

  const Row = ({ agent, state, note, stageN }: { agent: BuilderAgent; state: "ok" | "locked"; note?: string; stageN?: number }) => (
    <button disabled={state === "locked"} onClick={() => { onSelect(agent.id); setOpen(false); }}
      className={cn("flex w-full items-start gap-2.5 rounded-lg p-2 text-start", state === "locked" ? "opacity-60" : "hover:bg-muted", selected === agent.id && "bg-primary/5")}>
      <BuilderAvatar agent={agent} size={32} grey={state === "locked"} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-medium">{loc(agent.name, language)}{state === "locked" && <Lock className="h-3 w-3 text-muted-foreground" />}{selected === agent.id && state === "ok" && <Check className="h-3.5 w-3.5 text-primary" />}</span>
        <span className="block text-xs text-muted-foreground">{state === "locked" ? fill(t("bp_opens_at"), { n: stageN, stage: t(stageKeys[(stageN ?? 1) - 1]) }) : loc(agent.role, language)}</span>
        {note && <span className="block text-[11px] text-muted-foreground">{note}</span>}
      </span>
    </button>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex w-full items-center gap-2 rounded-lg border border-border bg-card/60 px-2.5 py-1.5 text-start hover:bg-muted">
          <BuilderAvatar agent={sel} size={28} />
          <span className="block min-w-0 flex-1 truncate text-sm font-medium">{loc(sel.name, language)}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[340px] p-2 sf-glass">
        <div className="px-1 pb-1 text-[11px] font-semibold uppercase text-muted-foreground">{t("bp_working_now")}</div>
        <Row agent={stageLead(curKey)} state="ok" />
        {stage >= fixerFromStage && <Row agent={BUILDER_AGENTS.fixer} state="ok" />}
        {stage > 1 && <>
          <div className="px-1 pb-1 pt-1.5 text-[11px] font-semibold uppercase text-muted-foreground">{t("bp_earlier")}</div>
          {stageKeys.slice(0, stage - 1).map((k) => <Row key={k} agent={stageLead(k)} state="ok" note={t("bp_reopen_note")} />)}
        </>}
        {stage < stageKeys.length && <>
          <div className="px-1 pb-1 pt-1.5 text-[11px] font-semibold uppercase text-muted-foreground">{t("bp_coming")}</div>
          {stageKeys.slice(stage).map((k, i) => <Row key={k} agent={stageLead(k)} state="locked" stageN={stage + 1 + i} />)}
        </>}
      </PopoverContent>
    </Popover>
  );
}

export { STAGE_LEAD };
