import { Pill } from "@solvfast/ui";
import { FileText } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { loc } from "@/lib/format";
import type { AgentOutputTable } from "@/data/types";

/** A structured agent output (refs 18/19) — a titled, bordered card with a "N rows" chip and a table. */
export function OutputTable({ table }: { table: AgentOutputTable }) {
  const { language } = useApp();
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/30 px-3 py-2">
        <span className="flex items-center gap-2 text-sm font-medium"><FileText className="h-4 w-4 text-success" /> {loc(table.title, language)}</span>
        {table.rows_label && <Pill className="bg-muted text-muted-foreground">{loc(table.rows_label, language)}</Pill>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-xs text-muted-foreground">{table.columns.map((c, i) => <th key={i} className="px-3 py-2 text-start font-medium">{loc(c, language)}</th>)}</tr></thead>
          <tbody>{table.rows.map((r, ri) => <tr key={ri} className="border-t border-border/60">{r.map((cell, ci) => <td key={ci} className="px-3 py-2 whitespace-nowrap">{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
