import { ChartContainer, type ChartConfig } from "@solvfast/ui/chart";
import { Line, LineChart, CartesianGrid, XAxis, YAxis, ReferenceLine, Tooltip } from "recharts";
import { useApp } from "@/contexts/AppContext";
import { fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";

const MONTHS = { en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"] };
const dateOnly = (s: string) => new Date(s.slice(0, 10) + "T00:00:00");
const diffDays = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);

/**
 * This-cycle credit use (R6 §2.6): a dated cumulative line over the whole agent cycle, a dashed allowance line,
 * a "Today" marker, and a pace projection computed from the average daily use so far. The line stops at today;
 * nothing is drawn for future days. The seeded daily figures already add up exactly to `used`.
 */
export function CycleChart({ daily, used, allowance, agentName, cycleStart, cycleEnd, today }: {
  daily?: number[]; used: number; allowance: number; agentName: string; cycleStart: string; cycleEnd: string; today: string;
}) {
  const { t, language } = useApp();
  if (!daily || daily.length === 0 || used <= 0) return <p className="py-6 text-center text-sm text-muted-foreground">{t("ag_no_usage")}</p>;

  const start = dateOnly(cycleStart), end = dateOnly(cycleEnd), todayD = dateOnly(today);
  const months = language === "ar" ? MONTHS.ar : MONTHS.en;
  const daysInCycle = diffDays(start, end) + 1;
  const label = (d: Date) => `${d.getDate()} ${months[d.getMonth()]}`;
  const labelAt = (i: number) => { const d = new Date(start); d.setDate(start.getDate() + i); return label(d); };
  const elapsed = Math.min(daily.length, diffDays(start, todayD) + 1); // days 15 Oct → today inclusive

  let cum = 0;
  const data = Array.from({ length: daysInCycle }).map((_, i) => {
    const dayCredits = i < elapsed ? daily[i] : undefined;
    if (dayCredits !== undefined) cum += dayCredits;
    return { label: labelAt(i), dayCredits, cumulative: i < elapsed ? cum : undefined };
  });

  // Pace from the average daily use so far.
  const avg = used / elapsed;
  const remaining = allowance - used;
  const reach = new Date(todayD); reach.setDate(todayD.getDate() + (avg > 0 ? Math.ceil(remaining / avg) : 0));
  const pace = remaining <= 0 || reach <= end
    ? fill(t("ag_pace_reaches"), { agent: agentName, date: `${reach.getFullYear()}-${String(reach.getMonth() + 1).padStart(2, "0")}-${String(reach.getDate()).padStart(2, "0")}` })
    : fill(t("ag_pace_within"), { agent: agentName });

  const config: ChartConfig = { cumulative: { label: t("ag_credits"), color: "hsl(var(--primary))" } };
  const ticks = [0, Math.floor((daysInCycle - 1) / 2), daysInCycle - 1].map((i) => labelAt(i));
  // §6.3 — axis runs to the higher of the allowance and the projected full-cycle total, plus 10%,
  // so the dashed allowance line always shows even when use stays below it.
  const projected = avg * daysInCycle;
  const yMax = Math.ceil(Math.max(allowance, projected) * 1.1);

  return (
    <div className="space-y-2">
      <ChartContainer config={config} className="h-48 w-full">
        <LineChart data={data} margin={{ top: 18, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="label" ticks={ticks} tickLine={false} axisLine={false} tickMargin={6} fontSize={11} reversed={language === "ar"} />
          <YAxis domain={[0, yMax]} tickLine={false} axisLine={false} width={34} fontSize={11} />
          <ReferenceLine y={allowance} stroke="hsl(var(--muted-foreground))" strokeDasharray="5 4" label={{ value: `${t("ag_allowance")} ${fmtNum(allowance, language)}`, position: "insideTopRight", fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
          <ReferenceLine x={label(todayD)} stroke="hsl(var(--primary))" strokeDasharray="2 2" label={{ value: t("ag_today"), position: "insideTop", dy: -12, fontSize: 10, fill: "hsl(var(--primary))" }} />
          <Tooltip content={<CycleTooltip />} />
          <Line dataKey="cumulative" type="monotone" stroke="var(--color-cumulative)" strokeWidth={2} dot={false} connectNulls={false} />
        </LineChart>
      </ChartContainer>
      <p className="text-xs text-muted-foreground">{pace}</p>
    </div>
  );
}

function CycleTooltip({ active, payload }: { active?: boolean; payload?: { payload: { label: string; dayCredits?: number; cumulative?: number } }[] }) {
  const { t, language } = useApp();
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  if (p.dayCredits === undefined) return null;
  return (
    <div className="rounded-lg border border-border bg-background p-2 text-xs shadow-md">
      <div className="font-medium">{p.label}</div>
      <div className="text-muted-foreground">{fill(t("ag_day_credits"), { n: fmtNum(p.dayCredits, language) })}</div>
      {p.cumulative !== undefined && <div className="text-muted-foreground">{fill(t("ag_cum_credits"), { n: fmtNum(p.cumulative, language) })}</div>}
    </div>
  );
}
