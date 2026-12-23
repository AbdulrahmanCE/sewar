import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Progress } from "@solvfast/ui";
import { Calendar, CalendarClock, Clock } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { FeedbackDialog } from "@/components/implementation/FeedbackDialog";
import { HelpRequestFlow } from "@/components/implementation/HelpRequestFlow";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import type { Session } from "@/data/types";

const MON = { ar: ["ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف", "ديس"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
const fmtDate = (iso: string, lang: "ar" | "en") => { const d = new Date(iso.slice(0, 10) + "T00:00:00"); return `${d.getDate()} ${MON[lang][d.getMonth()]} ${d.getFullYear()}`; };

/** Help → Sessions (I10 §4) — the home of team hours: the balance, upcoming sessions, then past sessions with the
 * hours each used and its request link. */
export default function Sessions() {
  const { t, language } = useApp();
  const lang = language === "ar" ? "ar" : "en";
  const navigate = useNavigate();
  const sess = useApi(["list_sessions"], api.list_sessions).data;
  const th = useApi(["get_team_hours"], api.get_team_hours).data;
  const today = useApi(["get_bootstrap"], api.get_bootstrap).data?.config?.today ?? "2026-11-13";
  const [help, setHelp] = useState(false);
  const [feedback, setFeedback] = useState<Session | null>(null);
  if (!sess || !th) return null;

  const all = [sess.next_session, ...(sess.history ?? [])].filter(Boolean) as Session[];
  const upcoming = all.filter((s) => s.date.slice(0, 10) >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = all.filter((s) => s.date.slice(0, 10) < today).sort((a, b) => b.date.localeCompare(a.date));
  const hasHours = th.bought > 0;
  const pct = th.bought > 0 ? (th.used / th.bought) * 100 : 0;

  const SessionRow = ({ s, upcoming: up }: { s: Session; upcoming?: boolean }) => (
    <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 text-sm first:border-0 first:pt-0">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">{up ? <Calendar className="h-4 w-4" /> : <CalendarClock className="h-4 w-4" />}</span>
      <div className="min-w-0 flex-1">
        <div className="font-medium">{loc(s.title, language)}</div>
        <div className="text-xs text-muted-foreground">{s.date} · {s.person}</div>
      </div>
      {typeof s.hours_used === "number" && s.hours_used > 0 && <span className="shrink-0 text-xs font-medium text-muted-foreground">{fill(t("th_hours_used"), { h: s.hours_used })}</span>}
      {s.request_id
        ? <Button variant="text" size="sm" onClick={() => navigate(`/help/requests/${s.request_id}`)}>{t("th_view_request")}</Button>
        : !up && !s.rating ? <Button variant="secondary" size="sm" onClick={() => setFeedback(s)}>{t("exec_leave_feedback")}</Button> : null}
    </div>
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={t("sess_title")} />

      {/* Team hours card (the home of the hours) */}
      <Card><CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[16px] font-bold"><Clock className="h-5 w-5 text-primary" /> {t("th_card_title")}</h2>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setHelp(true)}>{t("th_book_session")}</Button>
            <Button size="sm" variant="secondary" onClick={() => setHelp(true)}>{t("th_buy_hours")}</Button>
          </div>
        </div>
        {hasHours ? <>
          <div className="text-sm">
            <span className="font-semibold">{fill(t("th_left"), { left: th.left, bought: th.bought })}</span>
            {th.valid_until && <span className="text-muted-foreground"> · {fill(t("th_valid_until"), { date: fmtDate(th.valid_until, lang) })}</span>}
          </div>
          <Progress value={pct} />
        </> : <p className="text-sm text-muted-foreground">{t("sess_empty")}</p>}
      </CardContent></Card>

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-[16px] font-bold">{t("th_upcoming")}</h2>
          {upcoming.map((s) => <SessionRow key={s.id} s={s} upcoming />)}
        </CardContent></Card>
      )}

      {/* Past */}
      <Card><CardContent className="space-y-3 p-5">
        <h2 className="text-[16px] font-bold">{t("th_past")}</h2>
        {past.length === 0 ? <p className="text-sm text-muted-foreground">{t("th_no_sessions")}</p> : past.map((s) => <SessionRow key={s.id} s={s} />)}
      </CardContent></Card>

      {help && <HelpRequestFlow open onOpenChange={(v) => !v && setHelp(false)} prefill={{ type: "connect_system" }} />}
      {feedback && <FeedbackDialog open={!!feedback} onOpenChange={() => setFeedback(null)} session={feedback} />}
    </div>
  );
}
