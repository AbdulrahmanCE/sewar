import { useState } from "react";
import { Button, Label, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@solvfast/ui";
import { ChevronLeft, MoreHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { loc as fmtLoc } from "@/lib/format";
import type { ImplRecord, Loc } from "@/data/types";
import type { ModuleStep } from "@/lib/implementation/plan";
import { FieldInput } from "./ModuleView";

/** A record page built from the module's field config (I5 §6) — one component for every module. */
export default function RecordPage({ step, record, onBack, onSave, onDelete }: {
  step: ModuleStep;
  record: ImplRecord;
  onBack: () => void;
  onSave: (data: Record<string, string>) => Promise<void> | void;
  onDelete: () => Promise<void> | void;
}) {
  const { t, language } = useApp();
  const loc = (l: Loc) => fmtLoc(l, language);
  const [editing, setEditing] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>({ ...record.data });
  const set = (k: string, v: string) => setVals((p) => ({ ...p, [k]: v }));
  const titleKey = step.fields[0]?.key ?? "name";
  const title = vals[titleKey] || loc(step.label);
  const missing = step.fields.some((f) => f.required && !(vals[f.key]?.trim()));

  const save = async () => { await onSave(vals); setEditing(false); toast.success(t("iw_record_saved")); };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button onClick={onBack} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {loc(step.label)}
        </button>
        <div className="flex items-center gap-2">
          {editing
            ? <>
                <Button variant="secondary" size="sm" onClick={() => { setVals({ ...record.data }); setEditing(false); }}>{t("iw_cancel")}</Button>
                <Button size="sm" disabled={missing} onClick={save}>{t("iw_save")}</Button>
              </>
            : <Button size="sm" onClick={() => setEditing(true)}>{t("iw_edit")}</Button>}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="!rounded-lg" aria-label={t("iw_more")}><MoreHorizontal className="h-4 w-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={language === "ar" ? "start" : "end"}>
              <DropdownMenuItem className="text-destructive" onSelect={() => { if (confirm(t("iw_delete_confirm"))) void onDelete(); }}>
                <Trash2 className="h-4 w-4" /> {t("iw_delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <h2 className="mb-4 text-lg font-bold">{title}</h2>

      <div className="max-w-lg space-y-3">
        {step.fields.map((f) => (
          <div key={f.key} className="space-y-1.5" data-sel={`${loc(step.label)} › ${loc(f.label)}`}>
            <Label htmlFor={`r-${f.key}`}>{loc(f.label)}{f.required ? " *" : ""}</Label>
            {editing
              ? <FieldInput id={`r-${f.key}`} field={f} value={vals[f.key] ?? ""} onChange={(v) => set(f.key, v)} loc={loc} />
              : <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">{vals[f.key] || "—"}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
