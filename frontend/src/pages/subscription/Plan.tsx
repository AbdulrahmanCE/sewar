import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Card, CardContent, Button, Progress } from "@solvfast/ui";
import { PageHeader } from "@/components/layouts/PageHeader";
import { StatusChip } from "@/components/StatusChip";
import { AgentAvatar, usePlanLabel } from "@/components/agents/parts";
import { ChangePlanDialog } from "@/components/billing/ChangePlanDialog";
import { CancelDialog } from "@/components/billing/CancelDialog";
import { AddToPlanDialog } from "@/components/billing/AddToPlanDialog";
import { GetCopilotDialog } from "@/components/agents/GetCopilotDialog";
import { ChevronRight, Plus, Coins as CoinsIcon, Bot, ArrowUpCircle, ArrowDownCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtSar, fmtNum } from "@/lib/format";
import { appLogo } from "@/lib/logos";
import { fill } from "@/lib/interpolate";
import { TIERS, priceAtTier } from "@/lib/billing";
import type { MarketplaceItem } from "@/data/types";

export default function Plan() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const planLabel = usePlanLabel();

  const subRes = useApi(["get_subscription"], api.get_subscription).data;
  const defaultCard = useApi(["get_billing_settings"], api.get_billing_settings).data?.cards.find((c) => c.is_default);
  const wallet = useApi(["get_coin_wallet"], api.get_coin_wallet).data;
  const overview = useApi(["get_overview"], api.get_overview).data;
  const recommended = useApi(["list_recommended"], api.list_recommended).data;
  const agents = useApi(["list_hired_agents"], api.list_hired_agents).data?.agents ?? [];
  const catalogApps = useApi(["list_catalog_apps"], api.list_catalog_apps).data?.apps ?? [];
  const copilots = (useApi(["list_copilots"], api.list_copilots).data?.copilots ?? []).filter((c) => c.bought_total > 0);

  const [dir, setDir] = useState<"upgrade" | "downgrade" | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cpSeats, setCpSeats] = useState(false);
  // "View in Billing" from the AI Marketplace lands on #copilot — scroll it into view (O15 §2.2).
  const { hash } = useLocation();
  useEffect(() => {
    if (hash !== "#copilot" || !copilots.length) return;
    const id = setTimeout(() => document.getElementById("copilot")?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
    return () => clearTimeout(id);
  }, [hash, copilots.length]);
  const [addId, setAddId] = useState<string | null>(null);

  if (!subRes || !wallet || !overview || !recommended) return null;

  const s = subRes.subscription;
  const cn = s.counters;
  const tier = TIERS.find((x) => x.n === s.tier) ?? TIERS[0];
  const aiTotal = agents.reduce((n, a) => n + ((a as { credits_allowance?: number }).credits_allowance ?? 0), 0);
  const payByKey: Record<string, number> = Object.fromEntries(subRes.pay_lines.map((l) => [l.key, l.amount]));

  return (
    <div className="p-4 md:p-6 space-y-6">
      <PageHeader
        title={t("sub_plan_title")}
        actions={
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="text-[#11BF9D] hover:text-[#11BF9D] hover:bg-[#11BF9D]/10" onClick={() => setDir("upgrade")}><ArrowUpCircle className="h-4 w-4" /> {t("sub_upgrade")}</Button>
            {s.tier > 1 && <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => setDir("downgrade")}><ArrowDownCircle className="h-4 w-4" /> {t("sub_downgrade")}</Button>}
          </div>
        }
      />

      {/* 1.2 Your plan — hero */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div>
            <h2 className="text-2xl font-bold">{fill(t("plan_hero_title"), { n: s.tier, max: tier.max })}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{fill(t("plan_hero_sub"), { users: fmtNum(s.client.users, language), cycle: t(s.cycle === "annual" ? "plan_cycle_annual" : "plan_cycle_monthly"), date: s.next_billing })}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Tile k={t("sub_started")} v={s.started} />
            <Tile k={t("sub_term")} v={`${fmtNum(s.term_months, language)} ${t("sub_months")}`} />
            <Tile k={t("plan_monthly_total")} v={`${fmtSar(subRes.monthly_total, language)}`} onClick={() => navigate("/billing/payments")} />
          </div>
          {s.scheduled_tier && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
              <span>{fill(t("plan_scheduled_tier"), { n: s.scheduled_tier, date: s.next_billing })}</span>
              <Button variant="ghost" size="sm" onClick={async () => { await api.undo_tier_change(); toast.success(t("plan_change_undone")); }}>{t("undo")}</Button>
            </div>
          )}
          {defaultCard && (
            <div className="border-t border-border pt-3 text-sm text-muted-foreground">
              {t("bset_paid_with")} <span className="font-medium text-foreground">{defaultCard.brand} •••• {defaultCard.last4}</span> · <button onClick={() => navigate("/settings/payment-methods")} className="text-primary underline-offset-2 hover:underline">{t("bset_change_card")}</button>
            </div>
          )}
          <div className="border-t border-border pt-3">
            <button onClick={() => setCancelOpen(true)} className="text-xs text-destructive underline-offset-2 hover:underline">{t("sub_cancel_subscription")}</button>
          </div>
        </CardContent>
      </Card>

      {/* 1.3 Usage — three linked tiles, no buttons */}
      <div className="grid gap-4 sm:grid-cols-3">
        <UsageTile label={t("sub_impl_hours")} onClick={() => navigate("/help/sessions")}
          value={`${fmtNum(cn.impl_hours_used, language)} / ${fmtNum(cn.impl_hours_total, language)}`}
          pct={(cn.impl_hours_used / cn.impl_hours_total) * 100} />
        <UsageTile label={t("sub_ai_credits")} onClick={() => navigate("/agents/credits")}
          value={`${fmtNum(cn.ai_credits_used, language)} / ${fmtNum(aiTotal, language)}`}
          sub={fill(t("plan_credits_sub"), { n: agents.length })}
          pct={aiTotal ? (cn.ai_credits_used / aiTotal) * 100 : 0} />
        <UsageTile label={t("coins")} onClick={() => navigate("/billing/coins")}
          value={`${fmtNum(wallet.available, language)} / ${fmtNum(wallet.monthly_grant, language)}`}
          pct={(wallet.available / wallet.monthly_grant) * 100} />
      </div>

      {/* 2.4 What's in your plan — two balanced columns, nothing redirects */}
      <div>
        <h2 className="mb-3 text-lg font-semibold">{t("plan_whats_in")}</h2>
        <div className="grid items-stretch gap-4 lg:grid-cols-2">
          {/* Left — three groups: industry package · complementary package · add-ons (§3) */}
          <Card className="flex flex-col"><CardContent className="flex flex-1 flex-col gap-6 p-5">
            {(() => {
              const industry = overview.packages.filter((p) => loc(p.category, "en") === "Industry");
              const complementary = overview.packages.filter((p) => loc(p.category, "en") === "Complementary");
              const addons = overview.packages.flatMap((p) => p.addons).filter(Boolean);
              const pkgPrice = (p: typeof overview.packages[number]) => payByKey[p.id.replace("pkg-", "")];
              const PkgGroup = ({ label, pkgs }: { label: string; pkgs: typeof overview.packages }) => pkgs.length === 0 ? null : (
                <div className="flex flex-1 flex-col">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
                  {pkgs.map((p) => (
                    <div key={p.id} className="space-y-0">
                      <div className="flex h-12 items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2"><Logo src={appLogo(p.logo_key)} /> <span className="truncate font-semibold">{loc(p.name, language)}</span></span>
                        {pkgPrice(p) != null && <span className="shrink-0 font-medium">{fmtSar(pkgPrice(p), language)} <span className="text-xs font-normal text-muted-foreground">{t("per_month")}</span></span>}
                      </div>
                      {p.core.map((d) => d && (
                        <div key={d.id} className="flex h-12 items-center justify-between gap-2 border-t border-border/60 text-sm">
                          <span className="flex min-w-0 items-center gap-2 ps-7"><Logo src={appLogo(d.logo_key)} sm /> <span className="truncate">{loc(d.name, language)}</span> <StatusChip lifecycle="delivery" value={d.status} /></span>
                          <span className="shrink-0 text-xs text-muted-foreground">{t("plan_included")}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              );
              return (
                <>
                  <PkgGroup label={t("plan_grp_industry")} pkgs={industry} />
                  <PkgGroup label={t("plan_grp_complementary")} pkgs={complementary} />
                  {addons.length > 0 && (
                    <div className="flex flex-1 flex-col">
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("plan_grp_addons")}</div>
                      {addons.map((d) => d && (
                        <div key={d.id} className="flex h-12 items-center justify-between gap-2 border-t border-border/60 first:border-0 text-sm">
                          <span className="flex min-w-0 items-center gap-2"><Logo src={appLogo(d.logo_key)} /> <span className="truncate font-medium">{loc(d.name, language)}</span> <StatusChip lifecycle="delivery" value={d.status} /></span>
                          {payByKey[d.id.replace("dl-", "")] != null && <span className="shrink-0 font-medium">{fmtSar(payByKey[d.id.replace("dl-", "")], language)} <span className="text-xs font-normal text-muted-foreground">{t("per_month")}</span></span>}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 font-bold">
                    <span>{t("pay_total_month")}</span><span>{fmtSar(subRes.monthly_total, language)}</span>
                  </div>
                </>
              );
            })()}
          </CardContent></Card>

          {/* Right — Sewar + AI agents, stacked */}
          <div className="flex flex-col gap-4">
            <Card><CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2"><CoinsIcon className="h-5 w-5 text-primary" /> <span className="font-semibold">{t("plan_sewar_coins")}</span></span>
                <button onClick={() => navigate("/billing/coins")} className="shrink-0 text-xs text-primary hover:underline">{t("plan_manage")}</button>
              </div>
              <div className="text-sm text-muted-foreground">{fill(t("plan_coins_every_month"), { n: fmtNum(wallet.monthly_grant, language) })} · {fmtSar(payByKey["sewar"] ?? 0, language)} {t("per_month")}</div>
              <div className="text-sm">{fmtNum(wallet.available, language)} / {fmtNum(wallet.monthly_grant, language)} {t("available")}</div>
            </CardContent></Card>
            <Card className="flex-1"><CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2"><Bot className="h-5 w-5 text-primary" /> <span className="font-semibold">{t("sub_ai_agents")}</span></span>
                <button onClick={() => navigate("/agents")} className="shrink-0 text-xs text-primary hover:underline">{t("plan_manage")}</button>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{fill(t("plan_agents_on_team"), { n: fmtNum(agents.length, language) })}</span>
                <span>{fmtSar(payByKey["agents"] ?? 0, language)} {t("per_month")}</span>
              </div>
              <div className="space-y-2 pt-1">
                {agents.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2"><AgentAvatar agentKey={a.id} name={a.name} size={44} bare /> <span className="truncate">{loc(a.name, language)}</span></span>
                    <span className="shrink-0 text-muted-foreground">{fmtSar((a as { plan_price?: number }).plan_price ?? 0, language)}</span>
                  </div>
                ))}
              </div>
            </CardContent></Card>

            {copilots.length > 0 && (
              <Card id="copilot" className="scroll-mt-24"><CardContent className="space-y-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> <span className="font-semibold">{t("cp_senaiy")}</span></span>
                  <button onClick={() => setCpSeats(true)} className="shrink-0 text-xs text-primary hover:underline">{t("cp_manage_seats")}</button>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{fill(t("cp_who_has_seat"), { assigned: copilots.reduce((n, c) => n + c.assigned, 0), total: copilots.reduce((n, c) => n + c.bought_total, 0) })}</span>
                  <span>{fmtSar(copilots.reduce((n, c) => n + c.monthly_price, 0), language)} {t("per_month")}</span>
                </div>
                <div className="space-y-2 pt-1">
                  {copilots.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-muted-foreground">{fill(t("cp_bought_seats"), { std: c.bought.standard, prm: c.bought.premium })}</span>
                      <span className="shrink-0 text-muted-foreground">{fmtSar(c.monthly_price, language)}</span>
                    </div>
                  ))}
                </div>
              </CardContent></Card>
            )}
          </div>
        </div>
      </div>

      {/* 1.5 Recommended packages, then add-ons */}
      <RecoGroup title={t("sub_recommended_packages")} viewAll={t("sub_view_all_packages")} onViewAll={() => navigate("/marketplace")} items={recommended.packages} tier={s.tier} navigate={navigate} onAdd={setAddId} catalogApps={catalogApps} />
      <RecoGroup title={t("sub_recommended_addons")} viewAll={t("sub_view_all_addons")} onViewAll={() => navigate("/marketplace")} items={recommended.addons} tier={s.tier} navigate={navigate} onAdd={setAddId} catalogApps={catalogApps} />

      {dir && (
        <ChangePlanDialog open={!!dir} onOpenChange={(v) => !v && setDir(null)} direction={dir}
          onApplied={(msg) => toast.success(msg)} />
      )}
      {cancelOpen && <CancelDialog open={cancelOpen} onOpenChange={setCancelOpen} onCancelled={() => toast.success(t("pay_cancel_scheduled"))} />}
      {addId && <AddToPlanDialog open={!!addId} onOpenChange={(v) => !v && setAddId(null)} itemId={addId} />}
      {cpSeats && copilots[0] && <GetCopilotDialog open={cpSeats} onOpenChange={setCpSeats} copilotId={copilots[0].id} />}
    </div>
  );
}

function Logo({ src, sm }: { src?: string; sm?: boolean }) {
  const cls = sm ? "h-5 w-5" : "h-6 w-6";
  return src ? <img src={src} alt="" className={`${cls} rounded object-contain`} /> : <span className={`${cls} rounded bg-muted`} />;
}

function Tile({ k, v, onClick }: { k: string; v: string; onClick?: () => void }) {
  const inner = (
    <>
      <div className="text-xs text-muted-foreground">{k}</div>
      <div className="mt-0.5 flex items-center gap-1 font-semibold">{v}{onClick && <ChevronRight className="h-4 w-4 text-muted-foreground rtl:rotate-180" />}</div>
    </>
  );
  return onClick
    ? <button onClick={onClick} className="rounded-lg border border-border p-3 text-start hover:border-primary">{inner}</button>
    : <div className="rounded-lg border border-border p-3">{inner}</div>;
}

function UsageTile({ label, value, sub, pct, onClick }: { label: string; value: string; sub?: string; pct?: number; onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-start">
      <Card className="h-full transition-colors hover:border-primary">
        <CardContent className="p-5">
          <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{label}</span><ChevronRight className="h-4 w-4 text-muted-foreground rtl:rotate-180" /></div>
          <div className="mt-2 text-xl font-bold">{value}</div>
          {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
          {pct !== undefined && <Progress value={pct} className="mt-2" />}
        </CardContent>
      </Card>
    </button>
  );
}

function RecoGroup({ title, viewAll, onViewAll, items, tier, navigate, onAdd, catalogApps }: {
  title: string; viewAll: string; onViewAll: () => void; items: MarketplaceItem[]; tier: number; navigate: (to: string) => void; onAdd: (id: string) => void;
  catalogApps: { id: string; name: import("@/data/types").Loc }[];
}) {
  const { t, language } = useApp();
  if (items.length === 0) return null;
  const groupLabel = (g: string) => t(g === "industry" ? "mk_group_industry" : g === "addon" ? "mk_group_addon" : "mk_group_complementary");
  const appName = (id: string) => { const a = catalogApps.find((c) => c.id === id); return a ? loc(a.name, language) : null; };
  return (
    <Card>
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="text-sm text-primary underline-offset-2 hover:underline" onClick={onViewAll}>{viewAll}</button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((m) => {
            const apps = m.app_ids.map(appName).filter(Boolean) as string[];
            return (
              <div key={m.id} className="flex flex-col rounded-xl border border-border p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Logo src={appLogo(m.logo_key)} />
                  <span className="font-semibold">{loc(m.name, language)}</span>
                  <span className="shrink-0 whitespace-nowrap rounded-full border border-primary/40 px-2 py-0.5 text-[12px] font-medium text-primary">{groupLabel(m.group)}</span>
                </div>
                <p className="line-clamp-2 text-sm text-muted-foreground">{loc(m.desc, language)}</p>
                {apps.length > 0 && <p className="text-xs text-muted-foreground">{apps.join(language === "ar" ? " · " : " · ")}</p>}
                <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                  <span className="font-medium">{fmtSar(priceAtTier(m.monthly_price, tier), language)} <span className="text-xs font-normal text-muted-foreground">{t("per_month")}</span></span>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => navigate(`/marketplace/${m.id}`)}>{t("view")}</Button>
                    <Button variant="secondary" size="sm" onClick={() => onAdd(m.id)}><Plus className="h-4 w-4" /> {t("plan_add_to_plan")}</Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
