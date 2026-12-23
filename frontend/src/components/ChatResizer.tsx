import { useCallback, useEffect, useRef, useState } from "react";
import { GripVertical } from "lucide-react";

/**
 * B11 §4 — a draggable divider between the chat and the preview, shared by the App Builder and Implementation.
 * The chat width is clamped (≥320px, ≤55% of the window, preview never under 480px), remembered per screen in
 * localStorage (try/catch), reset to 400px on double-click, and nudged 24px with ← →. Collapsing hides the divider.
 */
const DEFAULT = 400, MIN = 320, PREVIEW_MIN = 480;

function maxWidth() {
  if (typeof window === "undefined") return 640;
  return Math.max(MIN, Math.min(window.innerWidth * 0.55, window.innerWidth - PREVIEW_MIN));
}
const clampW = (w: number) => Math.max(MIN, Math.min(w, maxWidth()));

export function useChatWidth(storageKey: string) {
  const [width, setWidthState] = useState<number>(() => {
    try { const v = localStorage.getItem(storageKey); if (v) return clampW(Number(v)); } catch { /* ignore */ }
    return DEFAULT;
  });
  const setWidth = useCallback((w: number) => {
    const c = clampW(w);
    setWidthState(c);
    try { localStorage.setItem(storageKey, String(c)); } catch { /* ignore */ }
  }, [storageKey]);
  // Re-clamp if the window shrinks.
  useEffect(() => {
    const onResize = () => setWidthState((w) => clampW(w));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return { width, setWidth, reset: () => setWidth(DEFAULT) };
}

/** The divider itself. `dir` flips which pointer direction grows the chat (RTL). */
export function ChatDivider({ width, setWidth, onReset, rtl }: { width: number; setWidth: (w: number) => void; onReset: () => void; rtl?: boolean }) {
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0); const startW = useRef(0);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    startX.current = e.clientX; startW.current = width; setDragging(true);
  };
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => { const dx = (e.clientX - startX.current) * (rtl ? -1 : 1); setWidth(startW.current + dx); };
    const up = () => setDragging(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [dragging, rtl, setWidth]);

  return (
    <>
      {/* While dragging, a full-screen overlay so the preview iframe/content can't steal the pointer or select text. */}
      {dragging && <div className="fixed inset-0 z-50 cursor-col-resize select-none" style={{ touchAction: "none" }} />}
      <div
        role="separator" aria-orientation="vertical" tabIndex={0} aria-label="Resize chat"
        onPointerDown={onPointerDown}
        onDoubleClick={onReset}
        onKeyDown={(e) => {
          const step = 24 * (rtl ? -1 : 1);
          if (e.key === "ArrowLeft") { e.preventDefault(); setWidth(width - step); }
          else if (e.key === "ArrowRight") { e.preventDefault(); setWidth(width + step); }
        }}
        className={`group relative z-10 flex w-2 shrink-0 cursor-col-resize items-center justify-center self-stretch ${dragging ? "" : ""}`}
      >
        {/* 1px line → violet on hover/drag */}
        <span className={`absolute inset-y-0 start-1/2 w-px -translate-x-1/2 ${dragging ? "bg-primary" : "bg-border group-hover:bg-primary"}`} />
        {/* 6-dot grip, shown on hover / while dragging */}
        <span className={`relative z-10 grid place-items-center rounded bg-primary text-primary-foreground opacity-0 transition-opacity ${dragging ? "opacity-100" : "group-hover:opacity-100 group-focus-visible:opacity-100"}`}>
          <GripVertical className="h-4 w-4" />
        </span>
      </div>
    </>
  );
}
