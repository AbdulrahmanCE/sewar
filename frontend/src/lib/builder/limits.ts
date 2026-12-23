/**
 * B12 §1 — a client may have only ONE Website project and ONE Client Mobile App project (custom portals and
 * Business Apps are unlimited). A Draft or Live one counts; an archived one does not.
 */
import type { SewarApp } from "@/data/types";

export const SINGLE_TYPES = ["website", "client_mobile"] as const;
export const isSingleType = (caseKey: string) => (SINGLE_TYPES as readonly string[]).includes(caseKey);

/** The existing non-archived project of this single-type, if any (the one the client must open to change). */
export function existingSingle(apps: SewarApp[], caseKey: string): SewarApp | undefined {
  if (!isSingleType(caseKey)) return undefined;
  return apps.find((a) => a.origin === "sewar" && a.case_key === caseKey && !a.archived);
}
