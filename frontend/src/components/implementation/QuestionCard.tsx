import { useEffect, useState } from "react";
import { Button, cn } from "@solvfast/ui";
import { Check, Plus } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { loc as fmtLoc } from "@/lib/format";
import type { Loc } from "@/data/types";
import type { P1Opt } from "@/data/implPhase1";
import OptIcon from "./OptIcon";

/** I13 §3 — the card the current phase-1 question shows. Options only (the question is in Senaiy's bubble). */
export type CardSpec =
  | { kind: "single-chips"; options: P1Opt[] }
  | { kind: "single-rows"; options: P1Opt[] }
  | { kind: "multi"; options: P1Opt[]; preselected?: string[]; allowOther?: boolean }
  | { kind: "roles"; groups: { key: string; label: string; options: P1Opt[]; preselected: string[] }[] }
  | { kind: "number"; fields: { key: string; label: string }[] }
  | { kind: "tools"; tools: P1Opt[]; toolsPre: string[]; oldData: P1Opt[] };

export type CardResult =
  | { label: string; values: string[] }
  | { label: string; roles: Record<string, string[]> }
  | { label: string; counts: Record<string, number> }
  | { label: string; tools: string[]; oldData: string[] };

const GLASS = "rounded-[20px] border border-foreground/10 bg-foreground/[0.04] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl";

export default function QuestionCard({ spec, onDone, embedded, saveLabel, onCancel, edit, editValue }: { spec: CardSpec; onDone: (r: CardResult) => void; embedded?: boolean; saveLabel?: string; onCancel?: () => void; edit?: boolean; editValue?: string[] }) {
  const { t } = useApp();
  const act = saveLabel ?? t("p1_continue");
  const Cancel = onCancel ? <Button size="sm" variant="text" onClick={onCancel}>{t("p1_edit_cancel")}</Button> : null;
  const Wrap = ({ children, hint }: { children: React.ReactNode; hint?: string }) => (
    <div className={embedded ? "" : GLASS}>
      {edit ? <div className="mb-2 text-[12px] text-muted-foreground">{t("p1_edit_your_answer")}</div> : hint && <div className="mb-2 text-[11px] text-muted-foreground">{hint}</div>}
      {children}
    </div>
  );
  if (spec.kind === "single-chips") return <Wrap hint={t("p1_pick_one")}><SingleChips options={spec.options} onDone={onDone} cancel={Cancel} edit={edit} selected={editValue} act={act} /></Wrap>;
  if (spec.kind === "single-rows") return <Wrap hint={t("p1_pick_one")}><SingleRows options={spec.options} onDone={onDone} cancel={Cancel} edit={edit} selected={editValue} act={act} /></Wrap>;
  if (spec.kind === "multi") return <Wrap hint={t("p1_pick_all")}><MultiChips options={spec.options} preselected={editValue ?? spec.preselected} allowOther={spec.allowOther} onDone={onDone} act={act} cancel={Cancel} /></Wrap>;
  if (spec.kind === "roles") return <Wrap><RolesCard groups={spec.groups} onDone={onDone} act={act} cancel={Cancel} /></Wrap>;
  if (spec.kind === "number") return <Wrap><NumberCard fields={spec.fields} onDone={onDone} act={act} cancel={Cancel} /></Wrap>;
  return <Wrap><ToolsCard tools={spec.tools} toolsPre={spec.toolsPre} oldData={spec.oldData} onDone={onDone} act={act} cancel={Cancel} /></Wrap>;
}

const useLoc = () => { const { language } = useApp(); return (l: Loc) => fmtLoc(l, language); };
const chipBase = "flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm transition";
const chipOff = "border-foreground/10 bg-foreground/[0.05] hover:bg-foreground/[0.09]";
const chipOn = "border-primary bg-primary/15 text-primary";

function Chip({ opt, on, onClick }: { opt: P1Opt; on: boolean; onClick: () => void }) {
  const loc = useLoc();
  return (
    <button onClick={onClick} className={cn(chipBase, on ? chipOn : chipOff)}>
      {on && <Check className="h-3.5 w-3.5" />}
      {(opt.icon || opt.brand) && <OptIcon icon={opt.icon} brand={opt.brand} />}
      {loc(opt.label)}
    </button>
  );
}

function SingleChips({ options, onDone, cancel, edit, selected, act }: { options: P1Opt[]; onDone: (r: CardResult) => void; cancel?: React.ReactNode; edit?: boolean; selected?: string[]; act?: string }) {
  const { t } = useApp(); const loc = useLoc();
  const [other, setOther] = useState<string | null>(null);
  const [sel, setSel] = useState<string>(selected?.[0] ?? "");
  const choose = (o: P1Opt) => { if (edit) setSel(o.key); else onDone({ label: loc(o.label), values: [o.key] }); };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => o.key === "other" ? (
          other === null
            ? <button key={o.key} onClick={() => (edit ? setSel("other") : setOther(""))} className={cn(chipBase, "border-dashed border-foreground/20 text-muted-foreground", edit && sel === "other" && chipOn)}><Plus className="h-3.5 w-3.5" /> {loc(o.label)}</button>
            : <input key={o.key} autoFocus value={other} onChange={(e) => setOther(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && other.trim()) onDone({ label: other.trim(), values: [o.key] }); }} placeholder={t("p1_type_it")} className={cn(chipBase, "w-40 border-dashed border-foreground/20 outline-none placeholder:text-muted-foreground focus:border-primary")} />
        ) : (
          <Chip key={o.key} opt={o} on={edit && sel === o.key} onClick={() => choose(o)} />
        ))}
      </div>
      {edit ? <div className="mt-3 flex items-center gap-2">{cancel}<Button size="sm" disabled={!sel} onClick={() => { const o = options.find((x) => x.key === sel); onDone({ label: o ? loc(o.label) : sel, values: [sel] }); }}>{act ?? t("p1_edit_save")}</Button></div> : cancel && <div className="mt-3">{cancel}</div>}
    </div>
  );
}

function SingleRows({ options, onDone, cancel, edit, selected, act }: { options: P1Opt[]; onDone: (r: CardResult) => void; cancel?: React.ReactNode; edit?: boolean; selected?: string[]; act?: string }) {
  const { t } = useApp(); const loc = useLoc();
  const [sel, setSel] = useState<string>(selected?.[0] ?? "");
  // Number-key shortcut (1,2,3…) answers immediately (not in edit mode).
  useEffect(() => {
    if (edit) return;
    const h = (e: KeyboardEvent) => {
      const a = document.activeElement?.tagName; if (a === "INPUT" || a === "TEXTAREA") return;
      const n = Number(e.key); if (n >= 1 && n <= options.length) onDone({ label: loc(options[n - 1].label), values: [options[n - 1].key] });
    };
    document.addEventListener("keydown", h); return () => document.removeEventListener("keydown", h);
  }, [options, onDone, loc, edit]);
  const choose = (o: P1Opt) => { if (edit) setSel(o.key); else onDone({ label: loc(o.label), values: [o.key] }); };
  return (
    <div className="flex flex-col gap-2">
      {options.map((o, i) => (
        <button key={o.key} onClick={() => choose(o)}
          className={cn("flex h-12 items-center gap-3 rounded-xl border px-3.5 text-start text-sm", edit && sel === o.key ? "border-primary bg-primary/15 text-primary" : "border-foreground/10 bg-foreground/[0.04] hover:border-foreground/20 hover:bg-foreground/[0.08]")}>
          {(o.icon || o.brand) && <OptIcon icon={o.icon} brand={o.brand} className="h-[18px] w-[18px]" />}
          <span className="flex-1">{loc(o.label)}</span>
          {edit && sel === o.key ? <Check className="h-4 w-4" /> : <span className="grid h-6 w-6 place-items-center rounded-md border border-foreground/10 text-xs text-muted-foreground">{i + 1}</span>}
        </button>
      ))}
      {edit ? <div className="mt-3 flex items-center gap-2">{cancel}<Button size="sm" disabled={!sel} onClick={() => { const o = options.find((x) => x.key === sel); onDone({ label: o ? loc(o.label) : sel, values: [sel] }); }}>{act ?? t("p1_edit_save")}</Button></div> : cancel && <div className="mt-3">{cancel}</div>}
    </div>
  );
}

/** Multi with optional preselection and an inline "+ Add" / Other chip. */
function MultiChips({ options, preselected, allowOther, onDone, act, cancel }: { options: P1Opt[]; preselected?: string[]; allowOther?: boolean; onDone: (r: CardResult) => void; act?: string; cancel?: React.ReactNode }) {
  const { t } = useApp(); const loc = useLoc();
  const [picked, setPicked] = useState<string[]>(preselected ?? []);
  const [extra, setExtra] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const toggle = (k: string) => setPicked((p) => p.includes(k) ? p.filter((x) => x !== k) : [...p, k]);
  const addExtra = () => { const v = draft.trim(); if (v) { setExtra((e) => [...e, v]); setDraft(""); } setAdding(false); };
  const result = (): CardResult => ({ label: [...options.filter((o) => picked.includes(o.key)).map((o) => loc(o.label)), ...extra].join("، "), values: [...picked, ...extra] });
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => <Chip key={o.key} opt={o} on={picked.includes(o.key)} onClick={() => toggle(o.key)} />)}
        {extra.map((e, i) => <span key={`x${i}`} className={cn(chipBase, chipOn)}><Check className="h-3.5 w-3.5" />{e}</span>)}
        {(allowOther ?? true) && (adding
          ? <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addExtra(); }} onBlur={addExtra} placeholder={t("p1_type_it")} className={cn(chipBase, "w-40 border-dashed border-foreground/20 outline-none placeholder:text-muted-foreground focus:border-primary")} />
          : <button onClick={() => setAdding(true)} className={cn(chipBase, "border-dashed border-foreground/20 text-muted-foreground hover:bg-foreground/[0.07]")}><Plus className="h-3.5 w-3.5" /> {t("p1_add")}</button>)}
      </div>
      <div className="mt-3 flex items-center gap-2">{cancel}<Button size="sm" disabled={picked.length === 0 && extra.length === 0} onClick={() => onDone(result())}>{act ?? t("p1_continue")}</Button></div>
    </div>
  );
}

function RolesCard({ groups, onDone, act, cancel }: { groups: { key: string; label: string; options: P1Opt[]; preselected: string[] }[]; onDone: (r: CardResult) => void; act?: string; cancel?: React.ReactNode }) {
  const { t } = useApp(); const loc = useLoc();
  const [state, setState] = useState<Record<string, string[]>>(() => Object.fromEntries(groups.map((g) => [g.key, g.preselected])));
  const toggle = (gk: string, rk: string) => setState((s) => ({ ...s, [gk]: s[gk].includes(rk) ? s[gk].filter((x) => x !== rk) : [...s[gk], rk] }));
  const finish = () => {
    const roles: Record<string, string[]> = {};
    for (const g of groups) roles[g.key] = g.options.filter((o) => state[g.key].includes(o.key)).map((o) => loc(o.label));
    onDone({ label: groups.map((g) => `${g.label}: ${roles[g.key].join(", ")}`).join(" · "), roles });
  };
  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <div key={g.key}>
          <div className="mb-1.5 text-xs font-semibold text-muted-foreground">{g.label}</div>
          <div className="flex flex-wrap gap-2">
            {g.options.map((o) => <Chip key={o.key} opt={o} on={state[g.key].includes(o.key)} onClick={() => toggle(g.key, o.key)} />)}
          </div>
        </div>
      ))}
      <div className="flex items-center gap-2">{cancel}<Button size="sm" onClick={finish}>{act ?? t("p1_continue")}</Button></div>
    </div>
  );
}

function NumberCard({ fields, onDone, act, cancel }: { fields: { key: string; label: string }[]; onDone: (r: CardResult) => void; act?: string; cancel?: React.ReactNode }) {
  const { t } = useApp();
  const [vals, setVals] = useState<Record<string, number>>(() => Object.fromEntries(fields.map((f) => [f.key, 1])));
  const set = (k: string, n: number) => setVals((v) => ({ ...v, [k]: Math.max(0, n) }));
  return (
    <div>
      <div className="flex flex-wrap gap-4">
        {fields.map((f) => (
          <div key={f.key} className="space-y-1">
            <div className="text-xs text-muted-foreground">{f.label}</div>
            <div className="flex items-center gap-1.5">
              <button onClick={() => set(f.key, vals[f.key] - 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-border hover:bg-muted">−</button>
              <span className="w-8 text-center text-sm font-semibold">{vals[f.key]}</span>
              <button onClick={() => set(f.key, vals[f.key] + 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-border hover:bg-muted">+</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">{cancel}<Button size="sm" onClick={() => onDone({ label: fields.map((f) => `${f.label} ${vals[f.key]}`).join(" · "), counts: vals })}>{act ?? t("p1_continue")}</Button></div>
    </div>
  );
}

function ToolsCard({ tools, toolsPre, oldData, onDone, act, cancel }: { tools: P1Opt[]; toolsPre: string[]; oldData: P1Opt[]; onDone: (r: CardResult) => void; act?: string; cancel?: React.ReactNode }) {
  const { t } = useApp(); const loc = useLoc();
  const [pt, setPt] = useState<string[]>(toolsPre);
  const [pd, setPd] = useState<string[]>([]);
  const toggle = (set: React.Dispatch<React.SetStateAction<string[]>>, k: string) => set((p) => p.includes(k) ? p.filter((x) => x !== k) : [...p, k]);
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 text-xs font-semibold text-muted-foreground">{t("p1_tools_a")}</div>
        <div className="flex flex-wrap gap-2">{tools.map((o) => <Chip key={o.key} opt={o} on={pt.includes(o.key)} onClick={() => toggle(setPt, o.key)} />)}</div>
      </div>
      <div>
        <div className="mb-1.5 text-xs font-semibold text-muted-foreground">{t("p1_tools_b")}</div>
        <div className="flex flex-wrap gap-2">{oldData.map((o) => <Chip key={o.key} opt={o} on={pd.includes(o.key)} onClick={() => toggle(setPd, o.key)} />)}</div>
      </div>
      <div className="flex items-center gap-2">{cancel}<Button size="sm" onClick={() => onDone({ label: [...tools.filter((o) => pt.includes(o.key)).map((o) => loc(o.label)), ...oldData.filter((o) => pd.includes(o.key)).map((o) => loc(o.label))].join("، "), tools: pt, oldData: pd })}>{act ?? t("p1_continue")}</Button></div>
    </div>
  );
}
