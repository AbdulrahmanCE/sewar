import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, Button, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@solvfast/ui";
import { ChevronLeft, Download, ChevronDown } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { downloadDocx } from "@/lib/docs/docx";
import { downloadPdf } from "@/lib/docs/pdf";
import type { DocModel } from "@/lib/docs/model";

/** Release notes (S2 §2.7) — written for users: what each role can do now, data/integrations, still open, support. */
export default function ImplRelease() {
  const { id = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();
  const rel = useApi(["get_impl_docs"], api.get_impl_docs).data?.releases.find((r) => r.id === id);
  const isAr = language === "ar";
  if (!rel) return <div className="p-4 md:p-6"><button onClick={() => navigate("/implementation")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("rel_back")}</button></div>;

  const roles = [
    { for: isAr ? "خدمة العملاء" : "Customer service", can: isAr ? "تسجيل العملاء والفرص ومتابعتها" : "Record and track customers and opportunities", where: "CRM" },
    { for: isAr ? "مدير المبيعات" : "Sales manager", can: isAr ? "اعتماد الفرص الكبيرة" : "Approve major opportunities", where: "CRM" },
  ];

  const model = (): DocModel => ({
    fileBase: `Rihlat_Implementation_Release_Notes_v${rel.version}`, title: `${loc(rel.name, language)} — ${t("rel_roles")}`, client: "Rihlat Travel", version: `v${rel.version}`, date: rel.date,
    blocks: [
      { type: "heading", level: 1, num: "1", text: t("rel_roles") },
      { type: "table", header: [t("rel_for"), t("rel_can"), t("rel_where")], rows: roles.map((r) => [r.for, r.can, r.where]) },
      { type: "heading", level: 1, num: "2", text: t("rel_data") },
      { type: "table", header: [t("rel_item"), t("rel_status")], rows: [[isAr ? "نقل العملاء" : "Customer migration", isAr ? "مكتمل" : "Done"], ["Stripe", isAr ? "مُسلّم" : "Delivered"]] },
      { type: "heading", level: 1, num: "3", text: t("rel_open") },
      { type: "table", header: [t("rel_item"), t("rel_closing")], rows: [[isAr ? "تقارير مخصّصة إضافية" : "Extra custom reports", "2026-11-30"]] },
      { type: "heading", level: 1, num: "4", text: t("rel_support") },
      { type: "para", text: t("rel_support_line"), muted: true },
    ],
  });

  return (
    <div className="mx-auto w-full max-w-3xl p-4 md:p-6 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => navigate("/implementation")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("rel_back")}</button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="secondary" size="sm"><Download className="h-4 w-4" /> {t("doc_download")} <ChevronDown className="h-4 w-4" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end"><DropdownMenuItem onClick={() => downloadPdf(model())}>PDF</DropdownMenuItem><DropdownMenuItem onClick={() => downloadDocx(model())}>Word (.docx)</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div><h1 className="text-xl font-bold">{loc(rel.name, language)} · v{rel.version}</h1><div className="text-sm text-muted-foreground">{rel.date}</div></div>

      <Card><CardContent className="space-y-2 p-5">
        <h2 className="text-lg font-semibold">{t("rel_roles")}</h2>
        <table className="w-full text-sm"><thead><tr className="border-b border-border text-start text-xs uppercase text-muted-foreground"><th className="py-1.5 text-start">{t("rel_for")}</th><th className="py-1.5 text-start">{t("rel_can")}</th><th className="py-1.5 text-start">{t("rel_where")}</th></tr></thead>
          <tbody>{roles.map((r, i) => <tr key={i} className="border-b border-border/60"><td className="py-1.5 pe-2">{r.for}</td><td className="py-1.5 pe-2">{r.can}</td><td className="py-1.5">{r.where}</td></tr>)}</tbody></table>
      </CardContent></Card>

      <Card><CardContent className="space-y-2 p-5">
        <h2 className="text-lg font-semibold">{t("rel_data")}</h2>
        <table className="w-full text-sm"><thead><tr className="border-b border-border text-start text-xs uppercase text-muted-foreground"><th className="py-1.5 text-start">{t("rel_item")}</th><th className="py-1.5 text-start">{t("rel_status")}</th></tr></thead>
          <tbody><tr className="border-b border-border/60"><td className="py-1.5">{isAr ? "نقل العملاء" : "Customer migration"}</td><td className="py-1.5">{isAr ? "مكتمل" : "Done"}</td></tr><tr className="border-b border-border/60"><td className="py-1.5">Stripe</td><td className="py-1.5">{isAr ? "مُسلّم" : "Delivered"}</td></tr></tbody></table>
      </CardContent></Card>

      <Card><CardContent className="space-y-2 p-5">
        <h2 className="text-lg font-semibold">{t("rel_open")}</h2>
        <div className="flex items-center justify-between text-sm"><span>{isAr ? "تقارير مخصّصة إضافية" : "Extra custom reports"}</span><span className="text-muted-foreground">{t("rel_closing")}: 2026-11-30</span></div>
      </CardContent></Card>

      <Card><CardContent className="space-y-1 p-5">
        <h2 className="text-lg font-semibold">{t("rel_support")}</h2>
        <p className="text-sm text-muted-foreground">{t("rel_support_line")}</p>
        <Button variant="secondary" size="sm" className="mt-1" onClick={() => navigate("/help/requests")}>{t("sup_requests_title")}</Button>
      </CardContent></Card>
    </div>
  );
}
