import { useState, type ReactNode } from "react";
import {
  ListView, Button, Pill, Input, Textarea, Label,
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem, cn,
} from "@solvfast/ui";
import { Plus, X } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { loc as fmtLoc } from "@/lib/format";
import type { ImplRecord, Loc } from "@/data/types";
import type { AppDef, ModField, ModuleStep } from "@/lib/implementation/plan";
import type { ColumnDef } from "@solvfast/ui";
import RecordPage from "./RecordPage";

export interface ModuleViewProps {
  app: AppDef;
  step: ModuleStep;
  rows: ImplRecord[];
  pulse: boolean;
  onScreenCreate: (data: Record<string, string>) => Promise<void> | void;
  onUpdate: (id: string, data: Record<string, string>) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
  readOnlyNote?: string;
  usersInfo?: { used: number; total: number };
  headerExtra?: ReactNode;
}

type Row = Record<string, string> & { id: string };

/** The real module screen inside the preview — a List View (house standard) + a create form; rows open a record page. */
export default function ModuleView(props: ModuleViewProps) {
  const { app, step, rows, pulse, onScreenCreate, onUpdate, onDelete, readOnlyNote, usersInfo, headerExtra } = props;
  const { t, language } = useApp();
  const loc = (l: Loc) => fmtLoc(l, language);
  const [open, setOpen] = useState(false);
  const [openRecordId, setOpenRecordId] = useState<string | null>(null);
  const now = Date.now();

  const atLimit = usersInfo ? usersInfo.used >= usersInfo.total : false;
  const listCols = step.fields.filter((f) => f.list !== false);

  const openRecord = rows.find((r) => r.id === openRecordId);
  if (openRecord) {
    return (
      <RecordPage step={step} record={openRecord}
        onBack={() => setOpenRecordId(null)}
        onSave={(d) => onUpdate(openRecord.id, d)}
        onDelete={async () => { await onDelete(openRecord.id); setOpenRecordId(null); }} />
    );
  }

  const data: Row[] = rows.map((r) => ({ id: r.id, _new: now - r.created_at < 2500 ? "1" : "", _src: r.source, ...r.data }));

  const columns: ColumnDef<Row>[] = listCols.map((f, i): ColumnDef<Row> => ({
    key: f.key,
    label: f.label,
    type: f.type === "number" ? "number" : f.type === "date" ? "date" : "text",
    render: i === 0 ? (row: Row) => (
      <span className="flex items-center gap-2">
        <span className="font-medium">{row[f.key] || "—"}</span>
        {row._src === "senaiy-draft" && <Pill className="bg-primary/10 text-primary">{t("iw_draft")}</Pill>}
        {row._new === "1" && <Pill className="bg-success/15 text-success">{t("iw_new")}</Pill>}
      </span>
    ) : undefined,
  }));

  const createLabel = step.create_label ? loc(step.create_label) : t("iw_create");

  const onRowClick = (row: Row) => setOpenRecordId(row.id);

  return (
    <div className="relative flex h-full flex-col">
      {readOnlyNote && (
        <div className="mb-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{readOnlyNote}</div>
      )}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{loc(step.label)}</h2>
          {usersInfo && <p className="text-xs text-muted-foreground">{t("iw_users_of").replace("{n}", String(usersInfo.used)).replace("{total}", String(usersInfo.total))}</p>}
        </div>
        {headerExtra}
      </div>

      <ListView<Row>
        rows={data}
        rowKey={(r) => r.id}
        storage={null}
        viewKey={`impl-${app.key}-${step.key}`}
        columns={columns}
        onRowClick={onRowClick}
        rowClassName={(r) => (r._new === "1" ? "animate-[pulse_1s_ease-in-out_2] bg-success/5" : undefined)}
        emptyMessage={t("iw_empty_list")}
        toolbarActions={
          <Button
            disabled={atLimit}
            className={cn(pulse && "ring-2 ring-primary ring-offset-2 ring-offset-background animate-pulse")}
            onClick={() => { if (!atLimit) setOpen(true); }}
          >
            <Plus className="h-4 w-4" /> {createLabel}
          </Button>
        }
      />
      {usersInfo && atLimit && (
        <p className="mt-2 text-xs text-muted-foreground">{t("iw_users_limit").replace("{total}", String(usersInfo.total))}</p>
      )}

      <CreateDialog
        open={open} onOpenChange={setOpen}
        title={createLabel} fields={step.fields} loc={loc} t={t}
        onSubmit={async (d) => { await onScreenCreate(d); setOpen(false); }}
      />
    </div>
  );
}

/** A create form built from the step's fields. */
export function CreateDialog({ open, onOpenChange, title, fields, onSubmit, loc, t }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; fields: ModField[];
  onSubmit: (data: Record<string, string>) => void; loc: (l: Loc) => string; t: (k: string) => string;
}) {
  const [vals, setVals] = useState<Record<string, string>>({});
  const set = (k: string, v: string) => setVals((p) => ({ ...p, [k]: v }));
  const missing = fields.some((f) => f.required && !(vals[f.key]?.trim()));
  const close = () => { onOpenChange(false); setVals({}); };
  const submit = () => { onSubmit(vals); setVals({}); };
  if (!open) return null;
  // The form lives INSIDE the preview panel (absolute to ModuleView's relative root), not over the whole page.
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-background/60 backdrop-blur-sm" onClick={close} />
      <div className="sf-glass-pane sf-glass-pane--airy relative z-10 w-full max-w-lg overflow-y-auto rounded-2xl p-5 shadow-xl" style={{ maxHeight: "calc(100% - 1rem)" }}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">{title}</h3>
          <Button variant="ghost" size="icon-sm" className="!rounded-lg" aria-label={t("iw_cancel")} onClick={close}><X className="h-4 w-4" /></Button>
        </div>
        <div className="space-y-3 py-1">
          {fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`f-${f.key}`}>{loc(f.label)}{f.required ? " *" : ""}</Label>
              <FieldInput id={`f-${f.key}`} field={f} value={vals[f.key] ?? ""} onChange={(v) => set(f.key, v)} loc={loc} />
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={close}>{t("iw_cancel")}</Button>
          <Button disabled={missing} onClick={submit}>{t("iw_save")}</Button>
        </div>
      </div>
    </div>
  );
}

export function FieldInput({ id, field, value, onChange, loc }: { id: string; field: ModField; value: string; onChange: (v: string) => void; loc: (l: Loc) => string }) {
  if (field.type === "textarea") return <Textarea id={id} rows={2} value={value} onChange={(e) => onChange(e.target.value)} />;
  if (field.type === "select") return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id}><SelectValue placeholder="—" /></SelectTrigger>
      <SelectContent>{(field.options ?? []).map((o, i) => <SelectItem key={i} value={loc(o)}>{loc(o)}</SelectItem>)}</SelectContent>
    </Select>
  );
  const type = field.type === "email" ? "email" : field.type === "phone" ? "tel" : field.type === "number" ? "number" : field.type === "date" ? "date" : "text";
  return <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} />;
}
