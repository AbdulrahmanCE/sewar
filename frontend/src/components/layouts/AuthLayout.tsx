import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { SENAIY, type SenaiyPose } from "@/lib/senaiy";
import solvfastLogo from "@/assets/solvfast-logo.png";
import agentCustomerService from "@/assets/agents/agent-customer-service.png";
import agentSales from "@/assets/agents/agent-sales.png";
import agentSocial from "@/assets/agents/agent-social-media-officer.png";
import agentPerformance from "@/assets/agents/agent-performance-analyst.png";
import agentGraphic from "@/assets/agents/agent-graphic-designer.png";
import agentGovernance from "@/assets/agents/agent-governance-advisor.png";
import agentOperations from "@/assets/agents/agent-operations.png";

/** Where the head sits horizontally in each (unflipped) pose, as a fraction of the figure's width. */
const HEAD_X: Record<SenaiyPose, number> = {
  pointing: 0.30, wave: 0.58, thinking: 0.55, phone: 0.55, shield: 0.55, thumbs_up: 0.52, thumbs_up_half: 0.52, arms_crossed: 0.5,
};

/**
 * The AI agents flying around Senaiy (A1d §2.1). Four NEAR ones sit in front of him (sharp, full opacity); three
 * FAR ones sit behind (blurred, dimmed). Each carries its own drift points + timing so none moves in sync. The
 * first two (the nearest) stay on small screens; the rest hide below 900px. None sits over his face/bubble.
 */
type Agent = { img: string; left: string; top: string; size: number; near: boolean; blur: number; op: number; dur: string; delay: string; x1: string; y1: string; x2: string; y2: string; x3: string; y3: string; mobileHide?: boolean };
const AGENTS: Agent[] = [
  // near (front, z above Senaiy) — in the side gutters only: 2 on the start side (top + leg), 2 on the end side
  // (top + leg, between Senaiy and the panel, ≥60px off its edge). None within 60px of his head or the bubble.
  { img: agentCustomerService, left: "3%", top: "16%", size: 96, near: true, blur: 0, op: 1, dur: "17s", delay: "0s", x1: "32px", y1: "-22px", x2: "-24px", y2: "20px", x3: "16px", y3: "26px" },
  { img: agentSocial, left: "1%", top: "56%", size: 108, near: true, blur: 0, op: 1, dur: "21s", delay: "-6s", x1: "26px", y1: "28px", x2: "-30px", y2: "-16px", x3: "20px", y3: "-28px" },
  { img: agentSales, left: "79%", top: "26%", size: 84, near: true, blur: 0, op: 1, dur: "19s", delay: "-3s", x1: "-24px", y1: "24px", x2: "20px", y2: "-18px", x3: "-14px", y3: "-24px", mobileHide: true },
  { img: agentPerformance, left: "78%", top: "60%", size: 82, near: true, blur: 0, op: 1, dur: "16s", delay: "-9s", x1: "-26px", y1: "-26px", x2: "18px", y2: "24px", x3: "-20px", y3: "16px", mobileHide: true },
  // far (behind, z below Senaiy, blurred & dimmed) — spread across top, middle and bottom
  { img: agentGraphic, left: "24%", top: "70%", size: 60, near: false, blur: 1.5, op: 0.7, dur: "22s", delay: "-2s", x1: "-20px", y1: "18px", x2: "24px", y2: "-14px", x3: "-12px", y3: "22px", mobileHide: true },
  { img: agentGovernance, left: "62%", top: "42%", size: 64, near: false, blur: 1.5, op: 0.72, dur: "20s", delay: "-11s", x1: "22px", y1: "-16px", x2: "-18px", y2: "20px", x3: "14px", y3: "18px", mobileHide: true },
  { img: agentOperations, left: "7%", top: "82%", size: 56, near: false, blur: 2, op: 0.62, dur: "18s", delay: "-5s", x1: "-18px", y1: "-20px", x2: "22px", y2: "16px", x3: "-10px", y3: "-18px", mobileHide: true },
];

/** The white speech bubble — short lines stay on one line (nowrap); tail points at his mouth (below, or to the
 *  side when it sits beside his head). */
function Bubble({ text, beside }: { text: string; beside?: boolean }) {
  return (
    <div className="sf-bubble-pop relative whitespace-nowrap rounded-[14px] bg-white px-3.5 py-2.5 text-[14px] font-semibold leading-snug text-[#1a1030] shadow-lg">
      {text}
      {beside
        ? <span className="absolute h-3 w-3 -translate-y-1/2 rotate-45 bg-white" style={{ insetInlineStart: -5, top: "50%" }} />
        : <span className="absolute -bottom-1.5 h-3 w-3 rotate-45 bg-white" style={{ insetInlineStart: 14 }} />}
    </div>
  );
}

/**
 * The sign-in scene (A1d) — a lit stage (Senaiy standing, AI agents flying around him) on the start side, and a
 * frosted glass form panel on the end side. The page fills the viewport with no scroll at desktop sizes; below
 * 900px it stacks as a 240px stage band over a full-width panel. Arabic mirrors the whole scene.
 */
export function AuthLayout({ pose, bubble, title, helper, children, below }: {
  pose: SenaiyPose; bubble: string; title: string; helper?: string;
  children: React.ReactNode; below?: React.ReactNode;
}) {
  const { language } = useApp();
  const company = useApi(["get_billing_settings"], api.get_billing_settings).data?.company;
  const onClientDomain = typeof window !== "undefined" && /\.solvfast\.com$/.test(window.location.hostname) && !/^(app|www|lovable|internal)\./.test(window.location.hostname);
  // The pointing pose must always point INTO the form panel. The art's open hand points to the viewer's RIGHT; the
  // panel sits on his END side. In LTR the panel is on the right, so the unflipped art already points at it. Arabic
  // mirrors the whole scene (panel on the left), so flip there (hand → left). Other poses never flip.
  const flip = pose === "pointing" ? language === "ar" : false;
  const physLeft = flip ? 1 - HEAD_X[pose] : HEAD_X[pose];       // head position from the left, after any flip
  const headStart = language === "ar" ? 1 - physLeft : physLeft; // …measured from the inline-start edge (RTL ↔)

  return (
    <div className="sf-app relative flex min-h-dvh flex-col overflow-auto bg-background text-foreground min-[900px]:h-dvh min-[900px]:flex-row min-[900px]:overflow-hidden">
      {/* Static colour glows behind the glass (logical `end` → they mirror in Arabic). */}
      <div className="sf-panel-glows pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <i style={{ insetInlineEnd: "6%", top: "4%", width: 440, height: 380, background: "rgba(254,78,24,.2)" }} />
        <i style={{ insetInlineEnd: "2%", bottom: "6%", width: 460, height: 400, background: "rgba(37,208,254,.18)" }} />
        <i style={{ left: "52%", bottom: "0%", width: 420, height: 380, background: "rgba(17,191,157,.15)" }} />
      </div>

      {/* ── Stage ── */}
      <div className="relative z-10 h-60 shrink-0 overflow-hidden min-[900px]:h-auto min-[900px]:basis-[53%]">
        <div className="sf-stage-light" aria-hidden="true" />
        <div className="sf-stage-grid" aria-hidden="true" />
        <div className="hidden min-[900px]:block sf-stage-floor" aria-hidden="true" />

        {/* Agents */}
        {AGENTS.map((a, i) => (
          <div key={i} aria-hidden="true"
            className={`sf-agent ${a.near ? "z-20" : "z-[5]"} ${a.mobileHide ? "hidden min-[900px]:block" : ""}`}
            style={{ insetInlineStart: a.left, top: a.top, width: a.size, ["--d" as string]: a.dur, ["--dl" as string]: a.delay,
              ["--x1" as string]: a.x1, ["--y1" as string]: a.y1, ["--x2" as string]: a.x2, ["--y2" as string]: a.y2, ["--x3" as string]: a.x3, ["--y3" as string]: a.y3 }}>
            <img src={a.img} alt="" style={{ filter: a.blur ? `blur(${a.blur}px)` : undefined, opacity: a.op }} />
          </div>
        ))}

        {/* Senaiy — he stands still (no float). Mobile: feet hang below the 240px band (only his upper body
            shows). Desktop: feet on the floor. */}
        <div className="absolute left-1/2 top-[70px] z-10 -translate-x-1/2 min-[900px]:top-auto min-[900px]:bottom-[8vh]">
          <div>
            <div className="relative">
              <img key={pose} src={SENAIY[pose]} alt="Senaiy" className="block h-[400px] w-auto object-contain object-bottom min-[900px]:h-[82vh]"
                style={{ transform: flip ? "scaleX(-1)" : undefined }} />
              {/* Bubble — BESIDE his head, towards the panel (never above), tail pointing back at his mouth. */}
              <div className="absolute top-[4%]" style={{ insetInlineStart: `calc(${headStart * 100}% + 56px)` }}>
                <Bubble key={bubble} text={bubble} beside />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Glass form panel ── (mobile: top corners 28px · desktop: a floating card, all corners 32px) */}
      <div className="sf-glass-panel relative z-10 flex flex-col justify-center rounded-ss-[28px] rounded-se-[28px] px-[6vw] py-10 min-[900px]:m-4 min-[900px]:basis-[47%] min-[900px]:rounded-ss-[32px] min-[900px]:rounded-se-[32px] min-[900px]:rounded-es-[32px] min-[900px]:rounded-ee-[32px]">
        {/* Toggles — the panel's top-end corner */}
        <div className="absolute end-5 top-5 z-30 flex items-center gap-1"><LanguageToggle /><ThemeToggle /></div>
        <div className="mx-auto w-full max-w-[420px]">
          <div className="flex items-center gap-3">
            {onClientDomain && company?.logo
              ? <img src={company.logo} alt="" className="h-11 w-11 rounded-lg object-contain" />
              : <img src={solvfastLogo} alt="" className="h-11 w-11 object-contain" />}
            <span className="text-2xl font-bold tracking-tight">{onClientDomain && company?.name ? company.name : "SolvFast"}</span>
          </div>
          <h1 className="mt-8 text-[32px] font-bold leading-tight">{title}</h1>
          {helper && <p className="mt-2 text-sm text-muted-foreground">{helper}</p>}
          <div className="mt-6">{children}</div>
          {below && <div className="mt-6">{below}</div>}
        </div>
      </div>
    </div>
  );
}
