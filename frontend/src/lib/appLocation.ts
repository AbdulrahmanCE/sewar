import type { ProjectDomain } from "@/data/types";

export interface AppLocation { kind: "app" | "website" | "portal"; address: string; openTarget: string }

/** Where a project lives (U2 §3.1): the address to show + the openDest target. Null for mobile (no single place). */
export function appLocation(caseKey: string | undefined, slug: string, domain?: ProjectDomain): AppLocation | null {
  const connected = domain && domain.state === "active" && domain.custom_domain ? domain.custom_domain : undefined;
  if (caseKey === "website") return { kind: "website", address: connected ?? domain?.default_address ?? "rihlat-website.solvfast.com", openTarget: "rihlat-website.solvfast.com/site" };
  if (caseKey === "client_portal") return { kind: "portal", address: connected ?? domain?.default_address ?? "rihlat-portal.solvfast.com", openTarget: "rihlat-portal.solvfast.com/portal" };
  if (caseKey === "business_app" || caseKey === "legacy_app") return { kind: "app", address: `rihlat.solvfast.com/app/${slug}`, openTarget: `rihlat.solvfast.com/app/${slug}` };
  return null; // client_mobile — Android/iPhone handled separately
}
