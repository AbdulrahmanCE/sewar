import type { SewarApp } from "@/data/types";

/**
 * Project statuses (B9 §1.2) — a display projection over the `app.status` lifecycle:
 *   Draft (never published) · Live (published, nothing newer) · Live · unpublished changes · Offline (unpublished).
 * There is no "in review" — publishing goes live straight away (B9 §1.1).
 */
export type ProjectState = "draft" | "live" | "live_unpublished" | "offline";

export function projectState(app: Pick<SewarApp, "status"> & { unsaved?: boolean }, unsaved?: boolean): ProjectState {
  const s = app.status;
  if (s === "offline") return "offline";
  const published = s.startsWith("published");
  const hasUnsaved = unsaved ?? app.unsaved ?? s === "published_changes_saved";
  if (published && hasUnsaved) return "live_unpublished";
  if (published) return "live";
  return "draft";
}
/** Was this project ever published and not taken offline? (drives the delete-vs-unpublish rule, B8 §6.2) */
export const isLive = (state: ProjectState) => state === "live" || state === "live_unpublished";

/** Back-compat shim for the two places that still read a coarse kind (Overview list, MyApps delete rule). */
export type ProjectNote = "unpublished_changes";
export function projectDisplay(app: Pick<SewarApp, "status"> & { unsaved?: boolean }): { kind: "draft" | "published" | "offline"; note?: ProjectNote } {
  const st = projectState(app);
  if (st === "offline") return { kind: "offline" };
  if (st === "live_unpublished") return { kind: "published", note: "unpublished_changes" };
  if (st === "live") return { kind: "published" };
  return { kind: "draft" };
}

export const PROJECT_TABS = ["settings", "versions"] as const;
export type ProjectTab = (typeof PROJECT_TABS)[number];
