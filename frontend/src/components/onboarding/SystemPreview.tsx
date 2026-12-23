import { useEffect, useMemo, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as sapi from "@/services/startApi";
import { loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { initials } from "@/lib/utils";
import { appLogo } from "@/lib/logos";
import { Icon } from "@/components/onboarding/parts";
import { industryByKey } from "@/lib/onboarding/config";
import { countryByCode, currencyFor, tzFor } from "@/lib/onboarding/geo";
import {
  SENAIY_LINES, fillLine, lineReady, restingKey, pctFor, taskFor, RANK, monogram, type Pose,
} from "@/lib/onboarding/preview";
import { industryShort } from "@/lib/onboarding/config";
import type { StartFlow as Flow, Loc } from "@/data/types";
import { SENAIY } from "@/lib/senaiy";

const POSE_IMG: Record<Pose, string> = SENAIY;

function Flag({ code }: { code?: string }) {
  if (!code) return null;
  return <span className={`fi fi-${code.toLowerCase()}`} style={{ width: "1.2em", height: ".9em", backgroundSize: "cover", borderRadius: 2 }} />;
}

/** Everything the panel derives from the flow (shared by the panel + the mobile strip). */
function usePreview(flow: Flow, activeStep: number, reached: number, screen: string) {
  const { language } = useApp();
  const a = flow.answers;
  const sol = useApi(["get_solution", a.industry], sapi.get_solution).data;
  const agentOpts = useApi(["get_agent_options", JSON.stringify(flow.agent_plans)], sapi.get_agent_options).data ?? [];
  const added = useMemo(() => agentOpts.filter((o) => o.plan), [agentOpts]);
  const addedCount = added.length;

  const pct = pctFor(flow, activeStep, addedCount);
  const hint = taskFor(flow, activeStep);
  const country = countryByCode(a.country?.toUpperCase());
  const currency = currencyFor(a.country?.toUpperCase());

  // Senaiy scene (one line per answer). Resting line for the current state; name is debounced; agent-added is transient.
  const resting = restingKey(flow, activeStep, screen);
  const ctx = {
    name: a.company_name ?? "", industry: industryByKey(a.industry) ? loc(industryShort(industryByKey(a.industry)), language) : "",
    city: a.city ?? "", currency, users: String(a.users ?? ""), count: String(sol?.apps.length ?? 4),
  };
  const [msg, setMsg] = useState(() => ({ key: resting, n: 0 }));
  const bump = (key: string) => setMsg((m) => ({ key, n: m.n + 1 }));
  const nameSpoken = useRef(!!a.company_name);           // already named (Back / prefill) → don't speak again
  const firstRun = useRef(true);
  const prevRank = useRef(RANK[resting] ?? 0);           // Senaiy stays silent when something is cleared (O11 §1.2)
  const prevAdded = useRef<Set<string>>(new Set(added.map((o) => o.id)));
  const lastAgentText = useRef<{ agent: string; app: string } | null>(null);

  // resting transitions (not the name — that one is debounced below); only speak on a forward move, skip the mount run
  useEffect(() => {
    const r = RANK[resting] ?? 0; const up = r > prevRank.current; prevRank.current = r;
    if (firstRun.current) { firstRun.current = false; return; }
    if (resting !== "name" && up) bump(resting);
    // eslint-disable-next-line
  }, [resting]);
  // name: speak once, 600ms after it first gets text
  useEffect(() => {
    if (!a.company_name) { nameSpoken.current = false; return; }
    if (nameSpoken.current) return;
    const id = setTimeout(() => { nameSpoken.current = true; bump("name"); }, 600);
    return () => clearTimeout(id);
    // eslint-disable-next-line
  }, [a.company_name]);
  // agent added → announce the newly added one
  const addedKey = added.map((o) => o.id).join(",");
  useEffect(() => {
    const now = new Set(added.map((o) => o.id));
    const newly = added.find((o) => !prevAdded.current.has(o.id));
    prevAdded.current = now;
    if (newly) {
      const appName = loc(sol?.apps.find((ap) => ap.id === newly.app)?.name ?? { ar: "", en: "" }, language);
      lastAgentText.current = { agent: loc(newly.name, language), app: appName };
      bump("agent_added");
    }
    // eslint-disable-next-line
  }, [addedKey]);

  const lineCtx = msg.key === "agent_added" && lastAgentText.current ? lastAgentText.current : ctx;
  // Never speak a line whose variable is still empty — fall back to the neutral opener (O12 §1).
  const safeKey = lineReady(msg.key, lineCtx as Record<string, string>) ? msg.key : "opens";
  const line = fillLine(safeKey, language, lineCtx);
  const pose: Pose = SENAIY_LINES[safeKey]?.pose ?? "wave";

  return { sol, added, addedCount, pct, hint, country, currency, line, pose, bubbleN: msg.n, appsRevealed: reached >= 2 };
}

// ════════════════════════════ The desktop panel ════════════════════════════
export function SystemPreview({ flow, activeStep, reached, screen }: { flow: Flow; activeStep: number; reached: number; screen: string }) {
  const { t, language } = useApp();
  const a = flow.answers;
  const p = usePreview(flow, activeStep, reached, screen);
  const ind = industryByKey(a.industry);
  const name = a.company_name ?? "";
  const signedIn = !!flow.verified;
  const firstName = (flow.account?.full_name ?? "").split(" ")[0];
  const clock = useClock(a.country?.toUpperCase());

  // tiles flip in once, the first time Your solution is reached
  const flipped = useRef(false);
  if (p.appsRevealed) flipped.current = true;
  const animateFlip = p.appsRevealed && !flipped.current;


  return (
    <div className="sf-glass-pane sf-glass-pane--airy flex h-full flex-col overflow-hidden rounded-[28px] px-5 pb-0 pt-[18px]">
      {/* 2.1 progress */}
      <div className="shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-[13px] text-muted-foreground">{t("sp_your_system")}</span>
          <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="onb-bar absolute inset-y-0 start-0 rounded-full" style={{ width: `${p.pct}%`, background: "linear-gradient(90deg,#FE4E18,#512195,#25D0FE)" }} />
          </div>
          <span className="text-sm font-bold">{p.pct}{t("sp_built")}</span>
        </div>
        <div className="mt-1 flex items-center gap-1 text-xs text-[#25D0FE]">
          {loc(p.hint.text, language)}
        </div>
      </div>

      {/* 2.2 system window */}
      <div className={`mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] border bg-background/40 ${name ? "border-border" : "border-dashed border-border"}`}>
        {/* header */}
        <div className="flex items-center gap-2.5 border-b border-border/60 px-4 py-3">
          {a.logo
            ? <img src={a.logo} alt="" className="h-8 w-8 shrink-0 rounded-lg border border-border object-contain" />
            : name
            ? <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold text-white" style={{ background: "linear-gradient(135deg,#FE4E18,#512195)" }}>{monogram(name)}</span>
            : <span className="h-8 w-8 shrink-0 rounded-lg bg-muted" />}
          <span className={`min-w-0 flex-1 truncate font-semibold ${name ? "" : "text-muted-foreground"}`}>{name || t("sp_your_company")}</span>
          {signedIn && (
            <span className="onb-chip-in flex shrink-0 items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">{initials(flow.account?.full_name)}</span>
              <span className="text-xs font-medium">{firstName} · {t("sp_admin")}</span>
            </span>
          )}
        </div>

        {/* chips */}
        <div className="flex items-center gap-1.5 overflow-hidden px-4 py-2.5 text-xs">
          {ind && <Chip><Icon name={ind.icon} className="h-3.5 w-3.5 text-primary" /> {loc(industryShort(ind), language)}</Chip>}
          {a.city && p.country && <Chip><Flag code={p.country.code} /> {a.city}, {p.country.name}</Chip>}
          {clock && a.city && <Chip><Clock className="h-3.5 w-3.5" /> {clock}</Chip>}
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-3">
          {/* apps */}
          <div>
            {p.appsRevealed && p.sol && (
              <div className="mb-2 flex items-center gap-2">
                {appLogo(p.sol.logo_key) && <img src={appLogo(p.sol.logo_key)} alt="" className="h-7 w-7 rounded object-contain" />}
                <span className="text-[15px] font-bold">{loc(p.sol.name, language)}</span>
              </div>
            )}
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t("sp_your_apps")}</div>
            <div className="grid grid-cols-4 gap-2">
              {(p.sol?.apps ?? Array.from({ length: 4 })).map((ap, i) => {
                const app = ap as { id: string; name: Loc; logo_key?: string } | undefined;
                const tileAgents = app ? p.added.filter((ag) => ag.app === app.id) : [];
                return (
                  <div key={app?.id ?? i} className={`relative grid h-[84px] place-items-center rounded-xl border p-2 text-center ${p.appsRevealed ? "border-border bg-card/60" : "border-dashed border-border"} ${animateFlip ? "onb-flip" : ""}`} style={animateFlip ? { animationDelay: `${i * 150}ms` } : undefined}>
                    {p.appsRevealed && app ? (
                      <div className="flex flex-col items-center gap-1">
                        {appLogo(app.logo_key) && <img src={appLogo(app.logo_key)} alt="" className="h-7 w-7 object-contain" />}
                        <span className="line-clamp-2 text-[10px] font-medium leading-tight">{loc(app.name, language)}</span>
                      </div>
                    ) : <span className="text-muted-foreground/50">?</span>}
                    {tileAgents.length > 0 && (
                      <div className="absolute -end-1.5 -top-1.5 flex">
                        {tileAgents.map((ag, j) => ag.avatar && <img key={ag.id} src={ag.avatar} alt="" className={`h-[26px] w-[26px] shrink-0 object-contain drop-shadow-sm ${j > 0 ? "-ms-2" : ""}`} />)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {!p.appsRevealed && <p className="mt-1.5 text-[11px] text-muted-foreground">{fill(t("sp_apps_wait"), { n: p.sol?.apps.length ?? 4 })}</p>}
          </div>
        </div>
      </div>

      {/* 2.3 Senaiy + bubble */}
      <div className="onb-senaiy-row relative mt-2 shrink-0">
        <img src={POSE_IMG[p.pose]} alt="" className="onb-senaiy-img absolute start-0 top-0" />
        <div key={p.bubbleN} className="onb-bubble onb-pop absolute top-6 ms-[150px] max-w-[240px] rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-[#1a1a1a] shadow-md">
          <span className="line-clamp-2"><Bubble text={p.line} /></span>
        </div>
      </div>
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="onb-chip-in inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-border bg-card/50 px-2 py-1">{children}</span>;
}
function Bubble({ text }: { text: string }) {
  return <>{text.split(/\*\*/).map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <span key={i}>{p}</span>))}</>;
}


function useClock(code?: string) {
  const tz = tzFor(code);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(id); }, []);
  if (!tz) return null;
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false, numberingSystem: "latn" }).format(now);
  } catch { return null; }
}

// ════════════════════════════ The mobile strip (<1200px) ════════════════════════════
export function SystemStrip({ flow, activeStep, reached, screen, className = "" }: { flow: Flow; activeStep: number; reached: number; screen: string; className?: string }) {
  const { t } = useApp();
  const a = flow.answers;
  const p = usePreview(flow, activeStep, reached, screen);
  const name = a.company_name ?? "";

  // When apps unlock, pop the 4 logos for 3s.
  const [showLogos, setShowLogos] = useState(false);
  const revealedOnce = useRef(false);
  useEffect(() => {
    if (p.appsRevealed && !revealedOnce.current) { revealedOnce.current = true; setShowLogos(true); const id = setTimeout(() => setShowLogos(false), 3000); return () => clearTimeout(id); }
  }, [p.appsRevealed]);

  return (
    <div className={`sf-glass-pane sf-glass-pane--airy flex h-16 items-center gap-3 overflow-hidden rounded-2xl px-3 ${className}`}>
      <img src={POSE_IMG[p.pose]} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover object-top" />
      {showLogos ? (
        <div className="onb-pop flex flex-1 items-center gap-2">
          {(p.sol?.apps ?? []).map((ap) => appLogo(ap.logo_key) && <img key={ap.id} src={appLogo(ap.logo_key)} alt="" className="h-7 w-7 object-contain" />)}
        </div>
      ) : (
        <span className="min-w-0 flex-1 truncate text-sm font-medium"><Bubble text={p.line} /></span>
      )}
      <div className="flex shrink-0 items-center gap-2">
        {a.logo
          ? <img src={a.logo} alt="" className="h-7 w-7 rounded-lg border border-border object-contain" />
          : name && <span className="grid h-7 w-7 place-items-center rounded-lg text-[10px] font-bold text-white" style={{ background: "linear-gradient(135deg,#FE4E18,#512195)" }}>{monogram(name)}</span>}
        <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-muted min-[420px]:block"><div className="onb-bar h-full rounded-full" style={{ width: `${p.pct}%`, background: "linear-gradient(90deg,#FE4E18,#512195,#25D0FE)" }} /></div>
        <span className="text-xs font-bold">{p.pct}{t("sp_built")}</span>
      </div>
    </div>
  );
}
