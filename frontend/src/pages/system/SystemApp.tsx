import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Card, CardContent, Button,
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
} from "@solvfast/ui";
import { ChevronDown, Wand2, LayoutGrid, Inbox, ChevronLeft } from "lucide-react";
import { Pill } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import type { Loc } from "@/data/types";

const L = (ar: string, en: string): Loc => ({ ar, en });
// Demo content for the client's own system (R5 §7.3) — these are the external system's records, not the console's.
const CONTRACTS = [
  { id: "CT-1042", supplier: L("مطارات القابضة", "Airports Holding"), value: 180000, end: "2027-03-01", status: L("ساري", "Active") },
  { id: "CT-1039", supplier: L("فنادق النخبة", "Elite Hotels"), value: 95000, end: "2026-12-15", status: L("ساري", "Active") },
  { id: "CT-1035", supplier: L("نقل الصحراء", "Desert Transport"), value: 62000, end: "2026-11-30", status: L("بانتظار الاعتماد", "Pending approval") },
  { id: "CT-1030", supplier: L("تأمين الخليج", "Gulf Insurance"), value: 240000, end: "2027-06-01", status: L("ساري", "Active") },
  { id: "CT-1021", supplier: L("مطاعم المذاق", "Taste Catering"), value: 48000, end: "2026-10-01", status: L("منتهٍ", "Expired") },
  { id: "CT-1018", supplier: L("تقنية سحابة", "Cloud Tech"), value: 130000, end: "2027-01-20", status: L("مسودة", "Draft") },
];
const PAYMENTS = [
  { id: "PM-5521", supplier: L("مطارات القابضة", "Airports Holding"), amount: 45000, date: "2026-11-01", status: L("مدفوعة", "Paid") },
  { id: "PM-5519", supplier: L("فنادق النخبة", "Elite Hotels"), amount: 23750, date: "2026-10-28", status: L("معتمدة", "Approved") },
  { id: "PM-5514", supplier: L("نقل الصحراء", "Desert Transport"), amount: 15500, date: "2026-10-25", status: L("مستحقة", "Due") },
  { id: "PM-5508", supplier: L("تأمين الخليج", "Gulf Insurance"), amount: 60000, date: "2026-10-20", status: L("مدفوعة", "Paid") },
  { id: "PM-5502", supplier: L("مطارات القابضة", "Airports Holding"), amount: 45000, date: "2026-10-01", status: L("مدفوعة", "Paid") },
  { id: "PM-5497", supplier: L("مطاعم المذاق", "Taste Catering"), amount: 12000, date: "2026-09-28", status: L("مدفوعة", "Paid") },
  { id: "PM-5491", supplier: L("تقنية سحابة", "Cloud Tech"), amount: 32500, date: "2026-09-20", status: L("معتمدة", "Approved") },
  { id: "PM-5486", supplier: L("فنادق النخبة", "Elite Hotels"), amount: 23750, date: "2026-09-15", status: L("مدفوعة", "Paid") },
];

/**
 * App shell on the client's system (§9.5) — inside SystemShell. Standard look: header with the app name + module
 * list + an empty content area. The app-switcher dropdown has "Start customizing" (→ the Sewar build screen,
 * owner always sees it) plus links to the other system apps.
 */
export default function SystemApp() {
  const { appId = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();

  const app = useApi(["get_system_app", appId], () => api.get_system_app(appId)).data?.app;
  const allApps = useApi(["get_launcher"], api.get_launcher).data?.apps ?? [];
  // Start customizing shows only for PUBLISHED apps built with Sewar (patch v1.2 §4.4 / Phase-3 §3 —
  // Rihlat Website + Supplier Contracts; the in-review/saved ones aren't on the system).
  const sewarApps = useApi(["list_apps"], api.list_apps).data?.apps ?? [];
  const isSewarBuilt = sewarApps.some((a) => a.id === appId && a.origin === "sewar" && a.status.startsWith("published"));
  const isSenaiy = appId === "app-senaiy";

  const modules = app?.modules ?? [];
  const [active, setActive] = useState(0);

  if (!app) return null;
  const others = allApps.filter((a) => a.id !== appId);

  return (
    <div className="mx-auto w-full max-w-6xl p-4 md:p-6 space-y-6">
      {/* App header + switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
            <LayoutGrid className="h-5 w-5" />
          </span>
          <h1 className="text-xl font-bold">{loc(app.name, language)}</h1>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="sm">
              {t("sys_switch_app")} <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56">
            {/* Start customizing → Sewar build screen — only for apps built with Sewar (§4.4). */}
            {isSewarBuilt && (
              <>
                <DropdownMenuItem onSelect={() => navigate(`/build/${appId}`)}>
                  <Wand2 className="h-4 w-4" /> {t("sys_start_customizing")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            {others.map((a) => (
              <DropdownMenuItem key={a.id} onSelect={() => navigate(`/system/app/${a.id}`)}>
                {loc(a.name, language)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="grid gap-6 md:grid-cols-[14rem_1fr]">
        {/* Module list */}
        <nav aria-label={t("sys_modules")} className="space-y-1">
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("sys_modules")}</p>
          {modules.map((m, i) => (
            <button
              key={m.en}
              type="button"
              onClick={() => (isSenaiy && m.en === "Logs" ? navigate("/system/agents/logs") : setActive(i))}
              aria-current={i === active}
              className={
                "flex w-full items-center rounded-lg px-3 py-2 text-start text-sm transition-colors " +
                (i === active ? "bg-primary/10 font-medium text-primary" : "text-foreground hover:bg-muted")
              }
            >
              {loc(m, language)}
            </button>
          ))}
        </nav>

        {/* Content area — real screens for the delivered apps (§7.3) */}
        {appId === "app-supplier-contracts" ? <ContractsView />
          : appId === "app-supplier-payments" ? <PaymentsView />
          : (
            <Card>
              <CardContent className="flex min-h-72 flex-col items-center justify-center gap-3 p-8 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-muted text-muted-foreground"><Inbox className="h-7 w-7" /></span>
                <h2 className="text-lg font-semibold">{t("sys_empty_title")}</h2>
                <p className="max-w-sm text-sm text-muted-foreground">{t("sys_empty_desc")}</p>
              </CardContent>
            </Card>
          )}
      </div>
    </div>
  );
}

function fmt(n: number, language: string) { return new Intl.NumberFormat(language === "ar" ? "ar" : "en").format(n) + (language === "ar" ? " ر.س" : " SAR"); }

function ContractsView() {
  const { t, language } = useApp();
  const [open, setOpen] = useState<typeof CONTRACTS[number] | null>(null);
  if (open) return (
    <Card><CardContent className="space-y-3 p-5">
      <button onClick={() => setOpen(null)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("sysc_contracts")}</button>
      <h2 className="text-lg font-bold">{open.id} · {loc(open.supplier, language)}</h2>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <Field k={t("sysc_supplier")} v={loc(open.supplier, language)} />
        <Field k={t("sysc_value")} v={fmt(open.value, language)} />
        <Field k={t("sysc_end")} v={open.end} />
        <Field k={t("sysc_status")} v={loc(open.status, language)} />
      </dl>
    </CardContent></Card>
  );
  return (
    <Card><CardContent className="p-0">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-border text-start text-muted-foreground">
          <Th>{t("sysc_contract")}</Th><Th>{t("sysc_supplier")}</Th><Th>{t("sysc_value")}</Th><Th>{t("sysc_end")}</Th><Th>{t("sysc_status")}</Th>
        </tr></thead>
        <tbody>{CONTRACTS.map((c) => (
          <tr key={c.id} onClick={() => setOpen(c)} className="cursor-pointer border-b border-border/60 last:border-0 hover:bg-muted/50">
            <Td>{c.id}</Td><Td>{loc(c.supplier, language)}</Td><Td>{fmt(c.value, language)}</Td><Td>{c.end}</Td><Td><Pill className="bg-muted text-muted-foreground">{loc(c.status, language)}</Pill></Td>
          </tr>
        ))}</tbody>
      </table>
    </CardContent></Card>
  );
}

function PaymentsView() {
  const { t, language } = useApp();
  const suppliers = Array.from(new Set(PAYMENTS.map((p) => p.supplier.en)));
  const [supplier, setSupplier] = useState("all");
  const rows = PAYMENTS.filter((p) => supplier === "all" || p.supplier.en === supplier);
  return (
    <Card><CardContent className="space-y-3 p-5">
      <select value={supplier} onChange={(e) => setSupplier(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm">
        <option value="all">{t("sysc_all_suppliers")}</option>
        {suppliers.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <table className="w-full text-sm">
        <thead><tr className="border-b border-border text-start text-muted-foreground">
          <Th>{t("sysc_payment")}</Th><Th>{t("sysc_supplier")}</Th><Th>{t("sysc_amount")}</Th><Th>{t("sysc_date")}</Th><Th>{t("sysc_status")}</Th>
        </tr></thead>
        <tbody>{rows.map((p) => (
          <tr key={p.id} className="border-b border-border/60 last:border-0">
            <Td>{p.id}</Td><Td>{loc(p.supplier, language)}</Td><Td>{fmt(p.amount, language)}</Td><Td>{p.date}</Td><Td><Pill className="bg-muted text-muted-foreground">{loc(p.status, language)}</Pill></Td>
          </tr>
        ))}</tbody>
      </table>
    </CardContent></Card>
  );
}

function Th({ children }: { children: React.ReactNode }) { return <th className="px-4 py-2 text-start font-medium">{children}</th>; }
function Td({ children }: { children: React.ReactNode }) { return <td className="px-4 py-2">{children}</td>; }
function Field({ k, v }: { k: string; v: string }) { return <div><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>; }
