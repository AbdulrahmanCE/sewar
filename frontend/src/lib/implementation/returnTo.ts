/** Where the back arrow in Senaiy Implementation returns to (I6 §1) — the Workspace, or the portal Overview. */
const KEY = "impl_return";

export function setImplReturn(path: string) {
  try { sessionStorage.setItem(KEY, path); } catch { /* ignore */ }
}

export function getImplReturn(): string {
  try { return sessionStorage.getItem(KEY) || "/system"; } catch { return "/system"; }
}

/** The i18n key for the back tooltip, chosen from the stored origin. */
export function implReturnLabelKey(): string {
  return getImplReturn() === "/overview" ? "iw_back_overview" : "iw_back_workspace";
}
