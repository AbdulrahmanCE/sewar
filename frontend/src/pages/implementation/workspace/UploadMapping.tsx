import { useMemo, useState } from "react";
import { Button, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@solvfast/ui";
import { Download } from "lucide-react";
import { fill } from "@/lib/interpolate";
import type { Loc } from "@/data/types";
import type { ModField } from "@/lib/implementation/plan";

export interface Parsed { columns: string[]; rows: Record<string, string>[]; isCsv: boolean }

/** Parse a CSV (comma, one header row). Good enough for the prototype's import demo. */
export function parseDelimited(text: string): { columns: string[]; rows: Record<string, string>[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { columns: [], rows: [] };
  const split = (l: string) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
  const columns = split(lines[0]);
  const rows = lines.slice(1).map((l) => { const cells = split(l); const o: Record<string, string> = {}; columns.forEach((c, i) => { o[c] = cells[i] ?? ""; }); return o; });
  return { columns, rows };
}

const IGNORE = "__ignore__";

export interface ImportResult { rows: Record<string, string>[]; skipped: number }

/** The I10 §2.3 mapping card — columns → fields, counts/problems, then "Bring them in" (free; moves on publish).
 * A file whose columns all match (a template) skips the mapping step and goes straight to the summary. */
export default function MappingCard({ fields, parsed, t, loc, done, moduleName, onDownloadTemplate, onBringIn, onCancel }: {
  fields: ModField[]; parsed: Parsed; t: (k: string) => string; loc: (l: Loc) => string;
  done?: boolean; moduleName: string; onDownloadTemplate: () => void;
  onBringIn: (r: ImportResult) => void; onCancel: () => void;
}) {
  const emailField = fields.find((f) => f.type === "email");
  const autoMatch = (col: string): string => {
    const c = col.toLowerCase().replace(/[^a-z]/g, "");
    const hit = fields.find((f) => { const k = f.key.toLowerCase(); const en = f.label.en.toLowerCase().replace(/[^a-z]/g, ""); return c.includes(k) || k.includes(c) || c === en; });
    return hit?.key ?? IGNORE;
  };
  const [map, setMap] = useState<Record<string, string>>(() => Object.fromEntries(parsed.columns.map((c) => [c, autoMatch(c)])));

  const emailCol = emailField ? parsed.columns.find((c) => map[c] === emailField.key) : undefined;
  const missing = useMemo(() => emailCol ? parsed.rows.filter((r) => !(r[emailCol]?.trim())).length : 0, [emailCol, parsed.rows]);

  // §3.1 gates: a file with no rows or no matched columns doesn't fit; required fields must be mapped first.
  const mappedKeys = Array.from(new Set(Object.values(map).filter((v) => v !== IGNORE)));
  const requiredMissing = fields.filter((f) => f.required && !mappedKeys.includes(f.key));
  const empty = parsed.rows.length === 0;
  const doesntFit = !empty && (mappedKeys.length === 0 || requiredMissing.length > 0);
  // A template-built file matches every column → skip the mapping UI, go straight to the price card.
  const autoFit = !empty && mappedKeys.length > 0 && requiredMissing.length === 0 && parsed.columns.every((c) => map[c] !== IGNORE);
  const missingNames = (requiredMissing.length ? requiredMissing : fields.filter((f) => f.required)).map((f) => loc(f.label)).join("، ");
  const buildResult = (): ImportResult => {
    const kept = emailCol ? parsed.rows.filter((r) => r[emailCol]?.trim()) : parsed.rows;
    const mapped = kept.map((r) => { const o: Record<string, string> = {}; parsed.columns.forEach((c) => { const fk = map[c]; if (fk && fk !== IGNORE) o[fk] = r[c]; }); return o; });
    return { rows: mapped, skipped: missing };
  };

  return (
    <div className="rounded-xl border border-border bg-card p-3 text-sm">
      <div className="mb-1 font-semibold">{autoFit ? t("i9t_matched_title") : t("iw_map_title")}</div>
      <div className="mb-2 text-xs text-muted-foreground">
        {autoFit ? fill(t("i9t_all_matched"), { rows: parsed.rows.length.toLocaleString() }) : t("iw_map_sub").replace("{rows}", parsed.rows.length.toLocaleString()).replace("{missing}", String(missing))}
      </div>
      {/* Mapping UI — hidden when a template file already matches every column. */}
      {!autoFit && !empty && (
        <div className="max-h-56 space-y-1.5 overflow-y-auto">
          {parsed.columns.map((c) => (
            <div key={c} className="flex items-center gap-2">
              <span className="w-28 shrink-0 truncate text-xs text-muted-foreground" title={c}>{c}</span>
              <span className="text-muted-foreground">→</span>
              <Select value={map[c]} onValueChange={(v) => setMap((p) => ({ ...p, [c]: v }))} disabled={done}>
                <SelectTrigger className="h-8 flex-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={IGNORE}>{t("iw_map_ignore")}</SelectItem>
                  {fields.map((f) => <SelectItem key={f.key} value={f.key}>{loc(f.label)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      )}
      {!done && (
        empty || doesntFit ? (
          <div className="mt-3 space-y-2 rounded-lg border border-warning/30 bg-warning/5 p-2.5">
            <p className="text-xs text-warning">{empty ? fill(t("i9t_file_empty"), { module: moduleName }) : fill(t("i9t_file_no_fit"), { module: moduleName, missing: missingNames })}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={onDownloadTemplate}><Download className="h-4 w-4" /> {t("i9t_download_template")}</Button>
              <Button size="sm" variant="text" onClick={onCancel}>{t("iw_cancel")}</Button>
            </div>
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-border bg-muted/30 p-2.5">
            <div className="text-sm font-semibold">{t("i9t_matched_title")}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => onBringIn(buildResult())}>{t("i9t_bring_them")}</Button>
              <Button size="sm" variant="text" onClick={onCancel}>{t("iw_cancel")}</Button>
            </div>
          </div>
        )
      )}
    </div>
  );
}
