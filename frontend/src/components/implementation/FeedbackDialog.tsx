import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Button, Textarea } from "@solvfast/ui";
import { Star } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import * as api from "@/services/api";
import type { Session } from "@/data/types";

/** Leave feedback (R2 §5) — five stars (required) + optional comment; saves to Session history. */
export function FeedbackDialog({ open, onOpenChange, session }: { open: boolean; onOpenChange: (v: boolean) => void; session: Session }) {
  const { t, language } = useApp();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  async function send() {
    if (!rating) return;
    await api.leave_feedback(session.id, rating, comment.trim());
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("fb_title")}</DialogTitle>
          <DialogDescription>{language === "ar" ? session.title.ar : session.title.en} · {session.date}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <div className="mb-1 text-sm font-medium">{t("fb_rating")}</div>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => setRating(n)} aria-label={`${n}`} className="p-0.5">
                  <Star className={`h-7 w-7 ${n <= rating ? "fill-warning text-warning" : "text-muted-foreground/40"}`} />
                </button>
              ))}
            </div>
          </div>
          <Textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder={t("fb_placeholder")} />
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>{t("cancel")}</Button>
          <Button disabled={!rating} onClick={send}>{t("fb_send")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
