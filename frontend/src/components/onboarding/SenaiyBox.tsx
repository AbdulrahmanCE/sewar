import { useEffect, useRef, useState } from "react";
import { Button } from "@solvfast/ui";
import { Paperclip, Mic, X } from "lucide-react";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import { useApp } from "@/contexts/AppContext";

// The prefixed SpeechRecognition isn't in lib.dom's types.
declare global {
  interface Window { webkitSpeechRecognition?: new () => SpeechRecognitionLike; SpeechRecognition?: new () => SpeechRecognitionLike }
}
interface SpeechRecognitionLike { lang: string; interimResults: boolean; continuous: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start(): void; stop(): void }

const fmtSize = (b: number) => (b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${Math.round(b / 1024)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

/**
 * The onboarding AI message box (O7 §1). Idle: a calm glass container with a static border and a muted Send.
 * Focused (clicking anywhere focuses the text area): the whole container border becomes a rotating brand gradient
 * and Send turns Flame (dark) / Violet (light). The text area is borderless and transparent. All look is in CSS
 * (`.onb-box`, `.onb-send`, `.onb-tool`); nothing here sets a focus ring on the inner rectangle.
 */
export default function SenaiyBox({ placeholder, onSubmit }: { placeholder: string; onSubmit: (text: string, files: File[]) => void }) {
  const { t, language } = useApp();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [listening, setListening] = useState(false);
  const [focused, setFocused] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const fallbackRef = useRef<ReturnType<typeof setTimeout>>();

  // Auto-grow 1 → 4 lines, then scroll.
  useEffect(() => {
    const ta = taRef.current; if (!ta) return;
    ta.style.height = "auto";
    const line = parseFloat(getComputedStyle(ta).lineHeight) || 20;
    ta.style.height = `${Math.min(ta.scrollHeight, line * 4 + 8)}px`;
  }, [text]);

  const hasContent = !!text.trim() || files.length > 0;
  const send = () => { if (!hasContent) return; onSubmit(text.trim(), files); setText(""); setFiles([]); };

  const toggleMic = () => {
    if (listening) { recRef.current?.stop(); clearTimeout(fallbackRef.current); setListening(false); return; }
    const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    setListening(true);
    if (SR) {
      const rec = new SR(); recRef.current = rec;
      rec.lang = language === "ar" ? "ar-SA" : "en-US"; rec.interimResults = true; rec.continuous = false;
      rec.onresult = (e) => { const last = e.results[e.results.length - 1]; setText((p) => (p ? p + " " : "") + last[0].transcript); };
      rec.onend = () => setListening(false);
      try { rec.start(); } catch { setListening(false); }
    } else {
      fallbackRef.current = setTimeout(() => { setText((p) => (p ? p + " " : "") + (language === "ar" ? "شركة سفر في الرياض، فريقنا ١٢ شخصًا." : "A travel company in Riyadh, our team is 12 people.")); setListening(false); }, 2000);
    }
  };
  useEffect(() => () => { recRef.current?.stop(); clearTimeout(fallbackRef.current); }, []);

  // Clicking anywhere in the container (not a control) focuses the text area.
  const focusOnBlank = (e: React.MouseEvent) => { if (!(e.target as HTMLElement).closest("button,input,textarea")) taRef.current?.focus(); };

  return (
    <div className="onb-box sf-glass-pane sf-glass-pane--airy p-3" onClick={focusOnBlank}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false); }}>
      {files.length > 0 && (
        <div className="mb-1.5 flex flex-wrap gap-1.5">
          {files.map((f, i) => (
            <span key={i} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2 py-1 text-xs">
              <span className="max-w-[12rem] truncate">{f.name}</span><span className="text-muted-foreground">{fmtSize(f.size)}</span>
              <button onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} aria-label={t("iw_cancel")}><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
      )}
      {/* one row: attach · mic · the growing text field · Send. The textarea grows upward (O10 §1.1). */}
      <div className="flex items-end gap-1.5">
        <input ref={fileRef} type="file" multiple accept="image/*,.pdf,.csv,.xlsx,.xls" className="hidden"
          onChange={(e) => { const fs = Array.from(e.target.files ?? []); if (fs.length) setFiles((p) => [...p, ...fs]); e.target.value = ""; }} />
        <button onClick={() => fileRef.current?.click()} aria-label={t("iw_attach")} className="onb-tool grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground"><Paperclip className="h-[18px] w-[18px]" /></button>
        <button onClick={toggleMic} aria-label={t("onb_mic")} aria-pressed={listening}
          className={`onb-tool flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-1.5 ${listening ? "!opacity-100 bg-destructive/10 text-destructive" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"}`}>
          <Mic className="h-[18px] w-[18px]" />
          {listening && <><span className="h-2 w-2 animate-pulse rounded-full bg-destructive" /><Waveform /></>}
        </button>
        <textarea ref={taRef} value={text} rows={1} aria-label={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={placeholder}
          className="block max-h-[112px] min-w-0 flex-1 resize-none self-center border-0 bg-transparent px-1 py-1.5 text-sm shadow-none outline-none ring-0 focus:ring-0 focus-visible:outline-none placeholder:text-muted-foreground" />
        {/* Focused → the real DS primary button (identical to Next); idle → a muted, non-clickable pill. */}
        {focused ? (
          <Button onMouseDown={(e) => e.preventDefault()} onClick={send} aria-label={t("send")} size="sm" className="h-8 shrink-0 rounded-full">
            <SenaiyMark monochrome className="h-4 w-4" /> {t("onb_ask_senaiy")}
          </Button>
        ) : (
          <button onClick={send} aria-label={t("send")} className="onb-send flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold">
            <SenaiyMark monochrome className="h-4 w-4" /> <span>{t("onb_ask_senaiy")}</span>
          </button>
        )}
      </div>
    </div>
  );
}

function Waveform() {
  return (
    <span className="flex items-end gap-0.5" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => <span key={i} className="onb-wave w-0.5 rounded-full bg-destructive" style={{ animationDelay: `${i * 120}ms` }} />)}
    </span>
  );
}
