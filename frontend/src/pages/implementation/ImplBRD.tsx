import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Textarea, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@solvfast/ui";
import { Download, ChevronDown, Check, Info } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import { downloadDocx } from "@/lib/docs/docx";
import { downloadPdf } from "@/lib/docs/pdf";
import { implPlanModel, implPlanScreenBlocks } from "@/lib/docs/implPlan";
import type { DocBlock } from "@/lib/docs/model";
import { SECONDARY } from "@/lib/buttons";
import * as api from "@/services/api";

/** Your implementation plan (U1 §3.4) — the plan filled with the client's answers; approve or ask for changes. */
export default function ImplBRD() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const docs = useApi(["get_impl_docs"], api.get_impl_docs).data;
  const config = useConfig();
  const [comment, setComment] = useState("");
  const [showComment, setShowComment] = useState(false);
  const isAr = language === "ar";
  const status = docs?.brd_status ?? "draft";
  const blocks = implPlanScreenBlocks(isAr);
  const model = () => implPlanModel(isAr, config?.today ?? "");

  return (
    <div className="p-4 md:p-6 space-y-5">
      <PageHeader title={t("impl_plan_title")} backTo="/implementation"
        actions={
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="secondary" size="sm"><Download className="h-4 w-4" /> {t("brd_download")} <ChevronDown className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end"><DropdownMenuItem onClick={() => downloadPdf(model())}>PDF</DropdownMenuItem><DropdownMenuItem onClick={() => downloadDocx(model())}>Word (.docx)</DropdownMenuItem></DropdownMenuContent>
          </DropdownMenu>
        } />

      <div className="w-full space-y-4">
        <div className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>{t("impl_plan_box")}</span>
        </div>

        <Card><CardContent className="space-y-3 p-5">
          {blocks.map((b, i) => <Block key={i} b={b} />)}
        </CardContent></Card>

        {/* Approval bar — only when Ready for your approval */}
        {status === "ready" && (
          <Card className="border-primary/40"><CardContent className="space-y-3 p-5">
            {!showComment ? (
              <div className="flex flex-wrap gap-2">
                <Button onClick={async () => { await api.approve_brd(); toast.success(t("brd_approved_toast")); navigate("/implementation"); }}><Check className="h-4 w-4" /> {t("impl_plan_approve")}</Button>
                <Button variant="secondary" onClick={() => setShowComment(true)}>{t("impl_plan_ask")}</Button>
              </div>
            ) : (
              <div className="space-y-2">
                <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("brd_your_comment")} />
                <div className="flex gap-2">
                  <Button disabled={!comment.trim()} onClick={async () => { await api.request_brd_changes(comment.trim()); toast.success(t("brd_changes_toast")); navigate("/implementation"); }}>{t("send")}</Button>
                  <Button variant="ghost" onClick={() => setShowComment(false)}>{t("cancel")}</Button>
                </div>
              </div>
            )}
          </CardContent></Card>
        )}
      </div>
    </div>
  );
}

function Block({ b }: { b: DocBlock }) {
  if (b.type === "heading") return <h2 className="pt-2 text-lg font-semibold first:pt-0">{b.num ? `${b.num}. ` : ""}{b.text}</h2>;
  if (b.type === "para") return <p className="text-sm text-muted-foreground">{b.text}</p>;
  if (b.type === "bullets") return <ul className="list-disc space-y-1 ps-5 text-sm">{b.items.map((it, i) => <li key={i}>{it}</li>)}</ul>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-border text-xs text-muted-foreground">{b.header.map((h, i) => <th key={i} className="px-3 py-1.5 text-start font-medium">{h}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, i) => <tr key={i} className="border-b border-border/60 last:border-0">{r.map((c, j) => <td key={j} className="px-3 py-1.5">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
