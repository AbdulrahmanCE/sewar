import { useState } from "react";
import {
  ListView, Button, Pill, Input, Textarea, Label, Switch, Checkbox, cn,
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuItem,
} from "@solvfast/ui";
import { Plus, HelpCircle, Sparkles, ChevronLeft } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { loc as fmtLoc } from "@/lib/format";
import type { ImplRecord, Loc } from "@/data/types";
import type { AppDef, ModuleStep } from "@/lib/implementation/plan";
import type { ColumnDef } from "@solvfast/ui";

type Ask = (q: string, ctx?: string, topicId?: string) => void;
interface Props {
  app: AppDef; step: ModuleStep; rows: ImplRecord[]; pulse: boolean; selectMode?: boolean;
  onSelect?: (label: string) => void; onAsk: Ask;
  onScreenCreate: (data: Record<string, string>) => Promise<void> | void;
}

const FIELD_GROUPS: { group: string; items: { key: string; label: Loc; choice?: boolean }[] }[] = [
  { group: "fl_grp_text", items: [{ key: "short", label: { ar: "نصّ قصير", en: "Short text" } }, { key: "long", label: { ar: "نصّ طويل", en: "Long text" } }, { key: "url", label: { ar: "رابط", en: "URL" } }] },
  { group: "fl_grp_choice", items: [{ key: "dropdown", label: { ar: "قائمة منسدلة", en: "Dropdown" }, choice: true }, { key: "radio", label: { ar: "اختيار واحد", en: "Radio" }, choice: true }, { key: "multi", label: { ar: "اختيار متعدّد", en: "Multi-select" }, choice: true }] },
  { group: "fl_grp_numbers", items: [{ key: "number", label: { ar: "رقم", en: "Number" } }, { key: "currency", label: { ar: "عملة", en: "Currency" } }, { key: "percent", label: { ar: "نسبة", en: "Percent" } }] },
  { group: "fl_grp_datetime", items: [{ key: "date", label: { ar: "تاريخ", en: "Date" } }, { key: "datetime", label: { ar: "تاريخ ووقت", en: "Date & time" } }] },
  { group: "fl_grp_contact", items: [{ key: "email", label: { ar: "بريد", en: "Email" } }, { key: "phone", label: { ar: "هاتف", en: "Phone" } }] },
  { group: "fl_grp_files", items: [{ key: "file", label: { ar: "ملف", en: "File" } }, { key: "image", label: { ar: "صورة", en: "Image" } }] },
  { group: "fl_grp_relational", items: [{ key: "link", label: { ar: "رابط سجلّ", en: "Link" } }, { key: "table", label: { ar: "جدول", en: "Table" } }] },
];

interface EField { id: string; typeKey: string; label: Loc; choice: boolean }
interface ESection { id: string; name: string; columns: 1 | 2 | 3; fields: EField[] }

export default function FieldLibrary(props: Props) {
  const { app, step, rows, pulse, selectMode = false, onSelect = () => {}, onAsk, onScreenCreate } = props;
  const { t, language } = useApp();
  const loc = (l: Loc) => fmtLoc(l, language);
  const [editing, setEditing] = useState(false);
  const now = Date.now();

  if (editing) return <Editor t={t} loc={loc} selectMode={selectMode} onSelect={onSelect} onAsk={onAsk}
    onCancel={() => setEditing(false)}
    onSave={async (name, count) => { await onScreenCreate({ name, description: "", fields_count: String(count) }); setEditing(false); }} />;

  type Row = { id: string; _new: string; _src: string; name: string; description: string; fields_count: string };
  const data: Row[] = rows.map((r) => ({ id: r.id, _new: now - r.created_at < 2500 ? "1" : "", _src: r.source, name: r.data.name ?? "", description: r.data.description ?? "", fields_count: r.data.fields_count ?? "0" }));
  const columns: ColumnDef<Row>[] = [
    { key: "name", label: { ar: "الاسم", en: "Name" }, render: (row) => (
      <span className="flex items-center gap-2">
        <span className="font-medium">{row.name || "—"}</span>
        {row._src === "senaiy-draft" && <Pill className="bg-primary/10 text-primary">{t("iw_suggested")}</Pill>}
        {row._new === "1" && <Pill className="bg-success/15 text-success">{t("iw_new")}</Pill>}
        {row.description && <span className="truncate text-xs text-muted-foreground">· {row.description}</span>}
      </span>
    ) },
    { key: "fields_count", label: { ar: "الحقول", en: "Fields" }, type: "number" },
  ];
  const createLabel = loc(step.create_label!);
  const sel = selectMode ? { "data-sel": `${loc(step.label)} › ${createLabel}`, onClickCapture: (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); onSelect(`${loc(step.label)} › ${createLabel}`); } } : {};

  return (
    <div className="flex h-full flex-col">
      <h2 className="mb-3 text-lg font-bold">{loc(step.label)}</h2>
      <ListView<Row> rows={data} rowKey={(r) => r.id} storage={null} viewKey={`impl-${app.key}-field_library`} columns={columns}
        rowClassName={(r) => (r._new === "1" ? "bg-success/5" : undefined)} emptyMessage={t("iw_empty_list")}
        toolbarActions={<Button {...sel} className={cn(pulse && "ring-2 ring-primary ring-offset-2 ring-offset-background animate-pulse")} onClick={() => { if (!selectMode) setEditing(true); }}><Plus className="h-4 w-4" /> {createLabel}</Button>} />
    </div>
  );
}

function Editor({ t, loc, selectMode, onSelect, onAsk, onCancel, onSave }: {
  t: (k: string) => string; loc: (l: Loc) => string; selectMode: boolean;
  onSelect: (label: string) => void; onAsk: Ask;
  onCancel: () => void; onSave: (name: string, count: number) => void;
}) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [wizard, setWizard] = useState(false);
  const [sections, setSections] = useState<ESection[]>([{ id: "s1", name: t("fl_g_basics"), columns: 2, fields: [] }]);
  const [selected, setSelected] = useState<string | null>(null);

  const totalFields = sections.reduce((n, s) => n + s.fields.length, 0);
  const allFields = sections.flatMap((s) => s.fields);
  const sel = allFields.find((f) => f.id === selected) ?? null;

  const addField = (sectionId: string, typeKey: string, label: Loc, choice: boolean) => {
    const id = `f${Math.random().toString(36).slice(2, 7)}`;
    setSections((ps) => ps.map((s) => s.id === sectionId ? { ...s, fields: [...s.fields, { id, typeKey, label, choice }] } : s));
    setSelected(id);
  };
  const addSection = () => setSections((ps) => [...ps, { id: `s${ps.length + 1}`, name: `${t("fl_sections")} ${ps.length + 1}`, columns: 2, fields: [] }]);
  const setCols = (sectionId: string, columns: 1 | 2 | 3) => setSections((ps) => ps.map((s) => s.id === sectionId ? { ...s, columns } : s));

  return (
    <div className="flex h-full flex-col">
      {/* Top */}
      <div className="mb-3 flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {loc({ ar: "مكتبة الحقول", en: "Field Library" })}</Button>
        <div className="ms-auto"><Button disabled={!name.trim()} onClick={() => onSave(name.trim(), totalFields)}>{t("fl_save_preset")}</Button></div>
      </div>
      <div className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="fl-name">{t("fl_name")} *</Label><Input id="fl-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="fl-desc">{t("fl_desc")}</Label><Input id="fl-desc" value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
        <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 sm:col-span-2">
          <div className="flex items-center gap-2"><span className="text-sm font-medium">{t("fl_wizard")}</span><span className="text-xs text-muted-foreground">— {t("fl_wizard_hint")}</span>
            <HelpButton onAsk={onAsk} q={t("fl_wizard")} ctx={`Field Library › ${t("fl_wizard")}`} topicId="wizard" />
          </div>
          <Switch checked={wizard} onCheckedChange={setWizard} aria-label={t("fl_wizard")} />
        </div>
      </div>

      {/* Body */}
      <div className="mt-3 grid min-h-0 flex-1 gap-3 lg:grid-cols-[1fr_320px]">
        {/* Canvas */}
        <div className="min-h-0 space-y-3 overflow-y-auto">
          {sections.map((s) => (
            <div key={s.id} className="rounded-lg border border-border p-3">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Input value={s.name} onChange={(e) => setSections((ps) => ps.map((x) => x.id === s.id ? { ...x, name: e.target.value } : x))} className="h-8 max-w-[12rem]" aria-label={t("fl_section_name")} />
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>{t("fl_columns")}</span>
                  {([1, 2, 3] as const).map((c) => (
                    <button key={c} type="button" onClick={() => setCols(s.id, c)} className={cn("h-6 w-6 rounded border text-xs", s.columns === c ? "border-primary bg-primary/10 text-primary" : "border-border")}>{c}</button>
                  ))}
                </div>
                {wizard && <Pill className="bg-info/15 text-info">{t("fl_wizard")}</Pill>}
              </div>
              <div className={cn("grid gap-2", s.columns === 1 ? "grid-cols-1" : s.columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
                {s.fields.map((f) => (
                  <button key={f.id} type="button" onClick={() => setSelected(f.id)}
                    className={cn("rounded-lg border px-3 py-2 text-start text-sm", selected === f.id ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/40")}>
                    <div className="font-medium">{loc(f.label)}</div>
                    <div className="text-[11px] text-muted-foreground">{f.typeKey}</div>
                  </button>
                ))}
                <AddFieldMenu t={t} loc={loc} onPick={(typeKey, label, choice) => addField(s.id, typeKey, label, choice)} />
              </div>
            </div>
          ))}
          <Button variant="secondary" size="sm" onClick={addSection}><Plus className="h-4 w-4" /> {t("fl_add_section")}</Button>
        </div>

        {/* Properties */}
        <div className="min-h-0 overflow-y-auto rounded-lg border border-border bg-card/40 p-3">
          <div className="mb-2 text-sm font-bold">{t("fl_props")}</div>
          {!sel ? <p className="text-sm text-muted-foreground">{t("fl_pick_field")}</p> : (
            <PropertyGroups field={sel} t={t} selectMode={selectMode} onSelect={onSelect} onAsk={onAsk} />
          )}
        </div>
      </div>
    </div>
  );
}

function AddFieldMenu({ t, loc, onPick }: { t: (k: string) => string; loc: (l: Loc) => string; onPick: (typeKey: string, label: Loc, choice: boolean) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex items-center justify-center gap-1 rounded-lg border border-dashed border-primary/40 px-3 py-2 text-sm text-primary hover:bg-primary/5"><Plus className="h-4 w-4" /> {t("fl_add_field")}</button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="max-h-80 overflow-y-auto">
        {FIELD_GROUPS.map((g) => (
          <div key={g.group}>
            <DropdownMenuLabel>{t(g.group)}</DropdownMenuLabel>
            {g.items.map((it) => <DropdownMenuItem key={it.key} onSelect={() => onPick(it.key, it.label, !!it.choice)}>{loc(it.label)}</DropdownMenuItem>)}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function HelpButton({ onAsk, q, ctx, topicId }: { onAsk: Ask; q: string; ctx: string; topicId?: string }) {
  return <button type="button" aria-label={`Help: ${q}`} onClick={() => onAsk(`What does ${q} mean?`, ctx, topicId)} className="text-muted-foreground hover:text-primary"><HelpCircle className="h-3.5 w-3.5" /></button>;
}

function Group({ titleKey, t, selectMode, onSelect, onAsk, askQ, topicId, children }: {
  titleKey: string; t: (k: string) => string; selectMode: boolean;
  onSelect: (label: string) => void; onAsk: Ask; askQ?: string; topicId?: string; children: React.ReactNode;
}) {
  const ctx = `Field Library › ${t(titleKey)}`;
  const sel = selectMode ? { "data-sel": ctx, onClickCapture: (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); onSelect(ctx); } } : {};
  return (
    <div {...sel} className="border-t border-border py-2 first:border-t-0">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t(titleKey)}
        <HelpButton onAsk={onAsk} q={askQ ?? t(titleKey)} ctx={ctx} topicId={topicId} />
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function PropertyGroups({ field, t, selectMode, onSelect, onAsk }: {
  field: EField; t: (k: string) => string; selectMode: boolean;
  onSelect: (label: string) => void; onAsk: Ask;
}) {
  const row = (label: string, node: React.ReactNode) => <div className="flex items-center justify-between gap-2"><span className="text-sm">{label}</span>{node}</div>;
  return (
    <div>
      {/* Basics — open by default */}
      <Group titleKey="fl_g_basics" t={t} selectMode={selectMode} onSelect={onSelect} onAsk={onAsk}>
        <Input placeholder={t("fl_title_en")} aria-label={t("fl_title_en")} className="h-8" />
        <Input placeholder={t("fl_title_ar")} aria-label={t("fl_title_ar")} className="h-8" dir="rtl" />
        <Input placeholder={t("fl_placeholder")} aria-label={t("fl_placeholder")} className="h-8" />
        {row(t("fl_required"), <Checkbox aria-label={t("fl_required")} />)}
        <Input placeholder={t("fl_default")} aria-label={t("fl_default")} className="h-8" />
      </Group>

      {field.choice && (
        <Group titleKey="fl_g_choices" t={t} selectMode={selectMode} onSelect={onSelect} onAsk={onAsk}>
          <Textarea rows={3} placeholder={t("fl_options")} aria-label={t("fl_options")} />
        </Group>
      )}

      <Group titleKey="fl_g_validation" t={t} selectMode={selectMode} onSelect={onSelect} onAsk={onAsk} askQ={t("fl_unique")} topicId="unique">
        {row(t("fl_unique"), <Checkbox aria-label={t("fl_unique")} />)}
        {row(t("fl_maxlen"), <Input type="number" aria-label={t("fl_maxlen")} className="h-8 w-20" />)}
        {row(t("fl_minmax"), <div className="flex gap-1"><Input aria-label={`${t("fl_minmax")} min`} className="h-8 w-14" /><Input aria-label={`${t("fl_minmax")} max`} className="h-8 w-14" /></div>)}
      </Group>

      <Group titleKey="fl_g_conditions" t={t} selectMode={selectMode} onSelect={onSelect} onAsk={onAsk} topicId="conditions">
        {([t("fl_show_when"), t("fl_required_when"), t("fl_readonly_when")] as const).map((lbl) => (
          <div key={lbl} className="space-y-1">
            <Label className="text-xs">{lbl}</Label>
            <div className="flex gap-1"><Input className="h-8 flex-1" aria-label={lbl} /><Button type="button" variant="secondary" size="sm" onClick={() => onAsk(`Generate the "${lbl}" condition`, `Field Library › ${t("fl_g_conditions")}`, "conditions")}><Sparkles className="h-3.5 w-3.5" /> {t("fl_generate")}</Button></div>
          </div>
        ))}
      </Group>

      <Group titleKey="fl_g_display" t={t} selectMode={selectMode} onSelect={onSelect} onAsk={onAsk}>
        {[["fl_show_in_list"], ["fl_use_filter"], ["fl_bold"], ["fl_hidden"], ["fl_readonly"]].map(([k]) => row(t(k), <Checkbox aria-label={t(k)} />))}
      </Group>
    </div>
  );
}
