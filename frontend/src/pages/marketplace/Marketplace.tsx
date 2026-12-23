import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Input, useListState, SavedFilters, FilterBuilder, type ColumnDef } from "@solvfast/ui";
import { Search, Plus, Store, Repeat } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { AddToPlanDialog } from "@/components/billing/AddToPlanDialog";
import { SwitchPackageDialog } from "@/components/billing/SwitchPackageDialog";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { appLogo } from "@/lib/logos";
import { priceAtTier, itemImplementation } from "@/lib/billing";
import * as api from "@/services/api";
import { loc, fmtSar } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import type { MarketplaceItem, MarketGroup } from "@/data/types";

const GROUP_KEY: Record<string, string> = { industry: "mk_group_industry", complementary: "mk_group_complementary", addon: "mk_group_addon" };
// Add-ons first, then complementary. The Apps marketplace doesn't offer industry packages.
const ORDER: MarketGroup[] = ["addon", "complementary"];
// In the complementary group, only Saqr and Sada are offered here.
const COMPLEMENTARY_SHOWN = new Set(["mk-saqr", "mk-sada"]);

type Row = MarketplaceItem & { _name: string };

export default function Marketplace() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const [addId, setAddId] = useState<string | null>(null);
  const [switchId, setSwitchId] = useState<string | null>(null);

  const tier = useApi(["get_subscription"], api.get_subscription).data?.subscription.tier ?? 1;
  const res = useApi(["list_marketplace", "all"], () => api.list_marketplace()).data;
  const groups = res?.groups ?? {};

  // §5.1 — only packages/apps the client has NOT bought; complementary is limited to Saqr + Sada.
  const rows = useMemo<Row[]>(() => ORDER
    .flatMap((g) => (groups[g] ?? []).filter((it) => !it.subscribed && (g !== "complementary" || COMPLEMENTARY_SHOWN.has(it.id))))
    .map((it) => ({ ...it, _name: loc(it.name, language) })), [groups, language]);

  // The Filter button + Saved filters (same as the AI marketplace): search by name, filter by type.
  const columns = useMemo<ColumnDef<Row>[]>(() => [
    { key: "_name", label: { en: "Name", ar: "الاسم" }, type: "text" },
    { key: "group", label: { en: "Type", ar: "النوع" }, type: "select", options: ORDER.map((g) => ({ value: g, label: t(GROUP_KEY[g]) })) },
  ], [t]);
  const list = useListState<Row>({ rows, columns, rowKey: (r) => r.id, searchFields: ["_name"], viewKey: "MarketplaceApps" });

  const visible = ORDER.map((g) => ({ g, items: list.rows.filter((r) => r.group === g) })).filter((x) => x.items.length > 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <PageHeader title={t("mk_title")} />

      {/* Build your own app (B2 §1.3) */}
      <Card><CardContent className="flex flex-wrap items-center gap-4 p-5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Plus className="h-6 w-6" /></span>
        <p className="min-w-0 flex-1 text-sm font-medium">{t("mk_build_own_q")}</p>
        <Button onClick={() => navigate("/build/apps/add")}><Plus className="h-4 w-4" /> {t("mk_build_app")}</Button>
      </CardContent></Card>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={list.search} onChange={(e) => list.setSearch(e.target.value)} placeholder={t("mk_search_ph")} aria-label={t("mk_search_ph")} className="ps-9" />
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <SavedFilters saved={list.saved} activeCount={list.activeCount} onApply={list.applySaved} onSave={list.saveCurrent} onDelete={list.removeSaved} />
          <FilterBuilder fields={list.filterFields} query={list.query} onChange={list.setQuery} activeCount={list.activeCount} />
        </div>
      </div>

      {visible.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">{t("mk_empty")}</CardContent></Card>
      ) : (
        visible.map(({ g, items }) => (
          <section key={g} className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground">{t(GROUP_KEY[g])}</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((it) => <MarketCard key={it.id} item={it} tier={tier}
                onView={() => navigate(`/marketplace/${it.id}`)} onAdd={() => setAddId(it.id)} onSwitch={() => setSwitchId(it.id)} />)}
            </div>
          </section>
        ))
      )}

      {addId && <AddToPlanDialog open={!!addId} onOpenChange={(v) => !v && setAddId(null)} itemId={addId} />}
      {switchId && <SwitchPackageDialog open={!!switchId} onOpenChange={(v) => !v && setSwitchId(null)} itemId={switchId} />}
    </div>
  );
}

function MarketCard({ item, tier, onView, onAdd, onSwitch }: {
  item: MarketplaceItem; tier: number; onView: () => void; onAdd: () => void; onSwitch: () => void;
}) {
  const { t, language } = useApp();
  const isIndustry = item.group === "industry";
  const monthly = priceAtTier(item.monthly_price, tier);
  const { fee } = itemImplementation(item.id, tier);
  return (
    <Card className="flex h-full flex-col"><CardContent className="flex flex-1 flex-col gap-3 p-5">
      <div className="flex items-start gap-3">
        {appLogo(item.logo_key) ? <img src={appLogo(item.logo_key)} alt="" className="h-12 w-12 shrink-0 object-contain" />
          : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-muted"><Store className="h-5 w-5 text-muted-foreground/60" /></span>}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{loc(item.name, language)}</h3>
          <span className="mt-1 inline-block w-fit shrink-0 whitespace-nowrap rounded-full border border-primary/40 px-2 py-0.5 text-[12px] font-medium text-primary">{t(GROUP_KEY[item.group])}</span>
        </div>
      </div>
      <p className="line-clamp-3 text-sm text-muted-foreground">{loc(item.desc, language)}</p>
      <div className="mt-auto space-y-3 pt-1">
        <div>
          <div className="text-sm font-medium">{t("mk_from")} {fmtSar(monthly, language)} <span className="text-xs font-normal text-muted-foreground">{t("per_month")}</span></div>
          <div className="text-xs text-muted-foreground">{fill(t("mk_plus_setup"), { amount: fmtSar(fee, language) })}</div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={onView}>{t("view")}</Button>
          {isIndustry
            ? <Button variant="secondary" size="sm" onClick={onSwitch}><Repeat className="h-4 w-4" /> {t("mk_switch")}</Button>
            : <Button variant="secondary" size="sm" onClick={onAdd}><Plus className="h-4 w-4" /> {t("plan_add_to_plan")}</Button>}
        </div>
      </div>
    </CardContent></Card>
  );
}
