import { useNavigate } from "react-router-dom";
import { Button, Card, CardContent, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@solvfast/ui";
import { Building2, Rocket, ArrowRight, ChevronDown, Globe } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import solvfastLogo from "@/assets/solvfast-logo.png";

/**
 * O1 — the public SolvFast landing page. The prototype opens here (route "/"), with NO Sewar sidebar.
 * Every "I Know What I Want" opens /start (customer onboarding); "Sign in" opens /overview (existing customer).
 * Same design system, glass and background as the workspace; its own Alexandria font; follows theme + language.
 */
// The CTA arrow points toward the reading direction: → in English, ← in Arabic. Hoisted so a language/theme
// toggle doesn't remount it. `label` is passed in to avoid reaching for context here.
function Cta({ label, large, onClick }: { label: string; large?: boolean; onClick: () => void }) {
  return (
    <Button onClick={onClick} className={large ? "h-[52px] px-7 text-base" : ""}>
      {label} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
    </Button>
  );
}

function Brand() {
  return (
    <span className="flex items-center gap-2">
      <img src={solvfastLogo} alt="" className="h-8 w-8 object-contain" />
      <span className="text-lg font-extrabold tracking-tight">SolvFast</span>
    </span>
  );
}

export default function Landing() {
  const { t, language, direction, toggleLanguage } = useApp();
  const navigate = useNavigate();
  const toStart = () => navigate("/start");
  const toWorkspace = () => navigate("/overview");

  const navGroups: { label: string; items: string[] }[] = [
    { label: t("lp_nav_services"), items: [t("lp_services_1"), t("lp_services_2"), t("lp_services_3"), t("lp_services_4")] },
    { label: t("lp_nav_solutions"), items: [t("lp_solutions_1"), t("lp_solutions_2"), t("lp_solutions_3"), t("lp_solutions_4")] },
    { label: t("lp_nav_company"), items: [t("lp_company_1"), t("lp_company_2"), t("lp_company_3"), t("lp_company_4")] },
  ];

  return (
    <div dir={direction} className="sf-app font-alexandria min-h-dvh bg-background text-foreground">
      {/* ── Header (sticky, glass, 72px) ─────────────────────────────── */}
      <header className="sticky top-0 z-30 h-[72px] border-b border-border sf-glass backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1200px] items-center gap-4 px-6">
          <Brand />
          <nav className="mx-auto hidden items-center gap-1 md:flex">
            {navGroups.map((g) => (
              <DropdownMenu key={g.label}>
                <DropdownMenuTrigger className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 outline-none hover:bg-muted hover:text-foreground">
                  {g.label} <ChevronDown className="h-3.5 w-3.5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center">
                  {g.items.map((it) => <DropdownMenuItem key={it}>{it}</DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-1 sm:gap-2">
            {/* DEV ONLY — straight to the workspace, no onboarding. Remove for production. */}
            <Button variant="secondary" size="sm" className="border border-dashed border-warning/60 text-warning" onClick={toWorkspace}>→ Workspace (dev)</Button>
            <Button variant="text" size="sm" onClick={toggleLanguage} aria-label="العربية / English"><Globe className="h-4 w-4" /> {language === "ar" ? "English" : "العربية"}</Button>
            <Button variant="text" size="sm" onClick={toWorkspace}>{t("lp_signin")}</Button>
            <span className="hidden sm:inline-flex"><Cta label={t("lp_cta")} onClick={toStart} /></span>
          </div>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="mx-auto grid max-w-[1200px] items-center gap-10 px-6 py-16 lg:min-h-[calc(100dvh-72px)] lg:grid-cols-2 lg:py-0">
        <div className="space-y-5">
          <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: "#25D0FE" }}>{t("lp_eyebrow")}</div>
          <h1 className="text-[36px] font-extrabold leading-[1.1] sm:text-[48px]">{t("lp_headline")}</h1>
          <p className="max-w-xl text-lg text-muted-foreground">{t("lp_subline")}</p>
          <div className="pt-1"><Cta label={t("lp_cta")} large onClick={toStart} /></div>
          <p className="text-sm text-muted-foreground">{t("lp_hero_note")}</p>
        </div>
        <Ladder />
      </section>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section className="mx-auto max-w-[1200px] px-6 py-16">
        <h2 className="mb-8 text-center text-[28px] font-bold">{t("lp_how_title")}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <HowCard n={1} icon={<Building2 className="h-6 w-6 text-primary" />} title={t("lp_how1_title")} line={t("lp_how1_line")} />
          <HowCard n={2} icon={<SenaiyMark className="h-6 w-6" />} title={t("lp_how2_title")} line={t("lp_how2_line")} />
          <HowCard n={3} icon={<Rocket className="h-6 w-6 text-primary" />} title={t("lp_how3_title")} line={t("lp_how3_line")} />
        </div>
        <div className="mt-8 flex justify-center"><Cta label={t("lp_cta")} large onClick={toStart} /></div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────── */}
      <footer className="border-t border-border sf-glass">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-6 py-10 md:grid-cols-2">
          <div className="space-y-2">
            <Brand />
            <p className="max-w-sm text-sm text-muted-foreground">{t("lp_foot_tagline")}</p>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{t("lp_foot_motto")}</p>
          </div>
          <div className="grid grid-cols-3 gap-4 md:justify-items-end">
            {navGroups.map((g) => (
              <div key={g.label} className="space-y-1.5">
                <div className="text-sm font-semibold">{g.label}</div>
                {g.items.slice(0, 3).map((it) => <div key={it} className="cursor-default text-sm text-muted-foreground hover:text-foreground">{it}</div>)}
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-3 gap-y-1 px-6 py-3 text-xs text-muted-foreground">
            <span className="cursor-default hover:text-foreground">{t("lp_foot_privacy")}</span><span>·</span>
            <span className="cursor-default hover:text-foreground">{t("lp_foot_terms")}</span><span className="ms-auto">{t("lp_foot_copy")}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// The ladder metaphor — five glass steps rising diagonally toward the end side, the top step glowing.
function Ladder() {
  const { t } = useApp();
  const steps = [
    { n: 1, name: t("lp_step1_name"), product: t("lp_step1_product"), color: "#25D0FE" },
    { n: 2, name: t("lp_step2_name"), product: t("lp_step2_product"), color: "#11BF9D" },
    { n: 3, name: t("lp_step3_name"), product: t("lp_step3_product"), color: "#512195" },
    { n: 4, name: t("lp_step4_name"), product: t("lp_step4_product"), color: "#FE4E18" },
    { n: 5, name: t("lp_step5_name"), product: t("lp_step5_product"), color: "#512195" },
  ];
  return (
    <div className="flex flex-col gap-3">
      {[...steps].reverse().map((s) => {
        const top = s.n === 5;
        return (
          <Card key={s.n} className="overflow-hidden ms-[calc(var(--i)*5.5%)] lg:ms-[calc(var(--i)*11%)]" style={{ "--i": s.n - 1, borderTop: `3px solid ${s.color}`, boxShadow: top ? `0 0 28px ${s.color}55` : undefined } as React.CSSProperties}>
            <CardContent className="flex items-center gap-3 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-bold" style={{ backgroundColor: `${s.color}22`, color: s.color }}>{s.n}</span>
              <div className="min-w-0">
                <div className="truncate font-semibold leading-tight">{s.name}</div>
                <div className="truncate text-xs text-muted-foreground">{s.product}</div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function HowCard({ n, icon, title, line }: { n: number; icon: React.ReactNode; title: string; line: string }) {
  return (
    <Card className="h-full">
      <CardContent className="space-y-2 p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-muted/40">{icon}</span>
          <span className="grid h-7 w-7 place-items-center rounded-full border border-border text-sm font-bold text-muted-foreground">{n}</span>
        </div>
        <h3 className="text-base font-bold">{title}</h3>
        <p className="text-sm text-muted-foreground">{line}</p>
      </CardContent>
    </Card>
  );
}
