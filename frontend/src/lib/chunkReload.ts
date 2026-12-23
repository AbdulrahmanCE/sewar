/**
 * B8 §0 — recover from "Failed to fetch dynamically imported module".
 *
 * Pages are lazy-loaded (code-split). After a rebuild the hashed chunk filenames change, but a preview tab that is
 * still running the OLD index/module-graph asks for a chunk that no longer exists → the dynamic import 404s. The
 * cause is a STALE BUILD REFERENCE, not a bad import (the build + typecheck pass). The cure is to reload the page
 * once so it fetches the fresh index + chunks. We guard with a 10s window so a genuinely broken chunk can't loop.
 */
const KEY = "sf_chunk_reload_at";
const WINDOW_MS = 10000;

export function isChunkError(err: unknown): boolean {
  const m = typeof err === "string" ? err : ((err as { message?: string })?.message ?? String(err ?? ""));
  return /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|dynamically imported module/i.test(m);
}

/** Reload at most once per 10s. Returns true if a reload was triggered (caller can render a "reloading" state). */
export function reloadOnceForChunk(): boolean {
  const last = Number(sessionStorage.getItem(KEY) || 0);
  if (Date.now() - last < WINDOW_MS) return false; // just reloaded → stop looping, let the error screen show
  sessionStorage.setItem(KEY, String(Date.now()));
  window.location.reload();
  return true;
}

/** Register the global listeners (call once, at startup). */
export function installChunkReload(): void {
  window.addEventListener("vite:preloadError", (e) => { e.preventDefault(); reloadOnceForChunk(); });
  window.addEventListener("unhandledrejection", (e) => { if (isChunkError((e as PromiseRejectionEvent).reason)) reloadOnceForChunk(); });
  window.addEventListener("error", (e) => { const ev = e as ErrorEvent; if (isChunkError(ev.error ?? ev.message)) reloadOnceForChunk(); });
}
