import { SYSTEM_BASE as base } from "@/lib/base";

/** Map a deliverable's address to the real in-app destination screen (R5 §7.3), or an external link. */
export function openDest(value: string, appId: string) {
  if (value.includes("/app/")) window.open(`${base}/system/app/${appId}`, "_blank");
  else if (value.includes("/portal")) window.open(`${base}/system/portal`, "_blank");
  else if (value.includes("/site")) window.open(`${base}/system/site`, "_blank");
  else window.open(`https://${value}`, "_blank");
}
