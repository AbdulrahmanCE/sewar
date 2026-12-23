import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Button } from "@solvfast/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import * as api from "@/services/api";

const SLOTS = ["09:00–11:00", "11:30–13:30", "14:00–16:00"];
const ENGINEER = "Ahmad Al-Rashid";

/** Schedule a session (R2 §4) — month calendar → free slots → confirm; moves the next session everywhere. */
export function ScheduleDialog({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (v: boolean) => void; onPick?: (day: string, slot: string) => void }) {
  const { t, language } = useApp();
  const today = new Date("2026-11-03");
  const [view, setView] = useState({ y: 2026, m: 10 }); // month is 0-indexed; 10 = November
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);

  const first = new Date(view.y, view.m, 1);
  const startPad = first.getDay(); // 0=Sun
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const monthName = new Intl.DateTimeFormat(language === "ar" ? "ar" : "en", { month: "long", year: "numeric" }).format(first);

  function selectable(dateStr: string, dow: number) {
    const dt = new Date(dateStr);
    if (dt <= today) return false;       // past / today
    if (dow === 5 || dow === 6) return false; // Fri / Sat
    return true;
  }

  async function confirm() {
    if (!day || !slot) return;
    // Pick-only mode (New request): hand the slot back; the booking happens when the request is sent.
    if (onPick) { onPick(day, slot); onOpenChange(false); return; }
    await api.schedule_session(day, slot);
    onOpenChange(false);
    toast.success(`${t("sch_moved")} ${day} · ${slot.split("–")[0]}`);
  }

  const dowLabels = language === "ar" ? ["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"] : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("sch_title")}</DialogTitle>
          <DialogDescription>{t("sch_subtitle")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon-sm" className="!rounded-lg" onClick={() => setView((v) => ({ ...v, m: v.m === 0 ? 11 : v.m - 1, y: v.m === 0 ? v.y - 1 : v.y }))}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /></Button>
            <span className="text-sm font-semibold">{monthName}</span>
            <Button variant="ghost" size="icon-sm" className="!rounded-lg" onClick={() => setView((v) => ({ ...v, m: v.m === 11 ? 0 : v.m + 1, y: v.m === 11 ? v.y + 1 : v.y }))}><ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {dowLabels.map((d) => <div key={d} className="py-1 text-muted-foreground">{d}</div>)}
            {Array.from({ length: startPad }).map((_, i) => <div key={`p${i}`} />)}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const n = i + 1;
              const dateStr = `${view.y}-${String(view.m + 1).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
              const dow = new Date(dateStr).getDay();
              const ok = selectable(dateStr, dow);
              const sel = day === dateStr;
              return (
                <button key={n} disabled={!ok} onClick={() => { setDay(dateStr); setSlot(null); }}
                  className={`aspect-square rounded-lg text-sm transition-colors disabled:cursor-not-allowed disabled:text-muted-foreground/30 ${sel ? "bg-primary text-primary-foreground" : ok ? "hover:bg-muted" : ""}`}>
                  {n}
                </button>
              );
            })}
          </div>

          {day && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">{t("sch_free_slots")}</div>
              <div className="flex flex-wrap gap-2">
                {SLOTS.map((s) => (
                  <button key={s} onClick={() => setSlot(s)} className={`rounded-full border px-3 py-1 text-sm ${slot === s ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"}`}>{s}</button>
                ))}
              </div>
            </div>
          )}

          {day && slot && (
            <div className="rounded-lg bg-muted/50 p-3 text-sm">{day} · {slot} {t("sch_with")} {ENGINEER}</div>
          )}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>{t("cancel")}</Button>
          <Button disabled={!day || !slot} onClick={confirm}>{t("sch_confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
