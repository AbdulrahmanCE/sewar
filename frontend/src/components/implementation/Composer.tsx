import { useRef, useState } from "react";
import { cn } from "@solvfast/ui";
import { Plus, ArrowUp, X } from "lucide-react";
import { useApp } from "@/contexts/AppContext";

/**
 * I14 §2 — one-row glass composer (radius 20px): + (40px) · a textarea that grows to 160px · Send (40px, Flame).
 * Send is disabled until there's text or a file. Attached files show as chips above the row. No microphone.
 */
export default function Composer({ onSend, placeholder, autoFocus, className, isBlocked, blockedHint }: {
  onSend: (text: string, files: File[]) => void; placeholder?: string; autoFocus?: boolean; className?: string;
  isBlocked?: (text: string) => boolean; blockedHint?: string;
}) {
  const { t } = useApp();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [blocked, setBlocked] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const canSend = text.trim().length > 0 || files.length > 0;

  const grow = () => { const ta = taRef.current; if (ta) { ta.style.height = "auto"; ta.style.height = Math.min(160, ta.scrollHeight) + "px"; } };
  const send = () => {
    if (!canSend) return;
    if (isBlocked?.(text.trim())) { setBlocked(true); return; }
    onSend(text.trim(), files); setText(""); setFiles([]); setBlocked(false);
    requestAnimationFrame(grow);
  };

  return (
    <div className={cn("rounded-[20px] border border-border bg-card/80 p-2 shadow-[0_20px_50px_-20px_rgba(0,0,0,.4),inset_0_1px_0_rgba(255,255,255,.06)] backdrop-blur-xl focus-within:border-foreground/20", className)}>
      {files.length > 0 && (
        <div className="mb-1.5 flex flex-wrap gap-1.5 px-1">
          {files.map((f, i) => (
            <span key={i} className="flex items-center gap-1.5 rounded-lg border border-border bg-muted px-2 py-1 text-xs">
              <span className="max-w-[160px] truncate">{f.name}</span>
              <button aria-label={t("iw_cancel")} onClick={() => setFiles((p) => p.filter((_, k) => k !== i))}><X className="h-3.5 w-3.5 text-muted-foreground" /></button>
            </span>
          ))}
        </div>
      )}
      {blocked && blockedHint && <div className="mb-1 px-2 text-xs text-warning">{blockedHint}</div>}
      <div className="flex items-end gap-2">
        <input ref={fileRef} type="file" accept=".xlsx,.csv,.pdf,.png,.jpg,.jpeg" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) setFiles((p) => [...p, f]); e.target.value = ""; }} />
        <button onClick={() => fileRef.current?.click()} aria-label={t("iw_attach")}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground">
          <Plus className="h-5 w-5" />
        </button>
        <textarea ref={taRef} autoFocus={autoFocus} value={text} rows={1}
          onChange={(e) => { setText(e.target.value); grow(); if (blocked) setBlocked(false); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={placeholder ?? t("p1_composer_ph")}
          className="max-h-[160px] min-h-[40px] flex-1 resize-none self-center bg-transparent px-1 py-2 text-[15px] leading-[22px] outline-none placeholder:text-muted-foreground" />
        <button onClick={send} disabled={!canSend} aria-label={t("iw_send")}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition disabled:opacity-35">
          <ArrowUp className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  );
}
