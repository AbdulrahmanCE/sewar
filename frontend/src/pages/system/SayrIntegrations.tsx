import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Input, Pill } from "@solvfast/ui";
import { Search, LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useConfig } from "@/hooks/useConfig";
import * as api from "@/services/api";
import { loc } from "@/lib/format";

/**
 * Sayr Studio → Integrations. The catalogue where an integration is connected once for the
 * whole system; individual projects then switch it on in their own Settings → Integrations.
 * Connecting is free (I10); government/accredited ones still go to an expert.
 */
export default function SayrIntegrations() {
  const { t, language } = useApp();
  const config = useConfig();
  const navigate = useNavigate();
  const isAr = language === "ar";
  const [q, setQ] = useState("");
  if (!config) return null;

  const list = config.integrations_catalogue.filter((it) => loc(it.name, language).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:p-6">
      <div>
        <h1 className="text-xl font-bold">{isAr ? "التكاملات" : "Integrations"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{isAr ? "اربط خدمة مرة واحدة هنا، ثم فعّلها في أي مشروع." : "Connect a service once here, then switch it on in any project."}</p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={isAr ? "ابحث في التكاملات…" : "Search integrations…"} className="ps-9" />
      </div>

      <div className="space-y-2">
        {list.map((it) => {
          const catName = loc(config.integration_categories.find((c) => c.key === it.category)!.name, language);
          const gov = it.level === "very_complex";  // government/accredited → an expert, not self-serve
          return (
            <Card key={it.key}><CardContent className="p-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-muted font-semibold text-muted-foreground">{loc(it.name, language).charAt(0)}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{loc(it.name, language)}</div>
                  <div className="text-xs text-muted-foreground">{catName}</div>
                </div>
                {it.status === "connected" && <Pill className="bg-success/15 text-success">{isAr ? "مربوط" : "Connected"}</Pill>}
                {it.status === "connecting" && <Pill className="bg-info/15 text-info">{isAr ? "قيد الربط" : "Connecting"}</Pill>}
                {it.status === "not_connected" && !gov && <Button size="sm" variant="secondary" onClick={async () => { await api.connect_integration(it.key); toast.success(t("i7_connecting")); }}>{t("i7_connect")}</Button>}
                {it.status === "not_connected" && gov && (
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/help/requests/new?category=expert`)}><LifeBuoy className="h-4 w-4" /> {isAr ? "اطلب خبيرًا" : "Ask an expert"}</Button>
                )}
              </div>
            </CardContent></Card>
          );
        })}
      </div>
    </div>
  );
}
