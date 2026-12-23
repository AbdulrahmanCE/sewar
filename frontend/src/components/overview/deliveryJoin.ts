import type { DeliveryItem } from "@/data/types";

/**
 * Seed-join: a package (Marketplace item) lists `app_ids` like `app-crm`; a delivery item carries no `app_id`,
 * only an id like `dl-crm`. Delivery items carry no explicit app link in the seed, so we match on the shared
 * token (`app-crm` → `crm` ← `dl-crm`). True against every seed row with no false positives. Reported as a
 * contract gap (delivery items should carry an `app_id`). If no delivery row matches, returns undefined.
 */
export function deliveryForApp(appId: string, delivery: DeliveryItem[]): DeliveryItem | undefined {
  const appTok = appId.replace(/^app-/, "");
  return delivery.find((d) => appTok.includes(d.id.replace(/^dl-/, "")));
}
