/** I8 — the "Presenter shortcuts" prototype control. On by default in Demo mode (O14), off for a new client.
 * Presenter-only state, so it lives in sessionStorage (not the business store) with a change event. */
import { getMode } from "@/lib/store";

const KEY = "sewar_presenter_shortcuts";
export const PRESENTER_EVENT = "sewar-presenter-change";

export function presenterShortcutsOn(): boolean {
  const v = sessionStorage.getItem(KEY);
  if (v === null) return getMode() === "demo";  // default follows the workspace mode
  return v === "1";
}
export function setPresenterShortcuts(on: boolean): void {
  sessionStorage.setItem(KEY, on ? "1" : "0");
  window.dispatchEvent(new Event(PRESENTER_EVENT));
}
