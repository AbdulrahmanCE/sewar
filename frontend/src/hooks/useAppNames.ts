import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { useApp } from "@/contexts/AppContext";
import type { Loc } from "@/data/types";

/** Resolves an app_id → its {ar,en} name via the mock API. Some agent `works_in` ids (e.g. app-knowledge-hub)
 * have no app record; those fall back to a readable label derived from the id. */
export function useAppNames() {
  const { language } = useApp();
  const apps = useApi(["list_apps"], api.list_apps).data?.apps ?? [];
  const catalog = useApi(["list_catalog_apps"], api.list_catalog_apps).data?.apps ?? [];
  const system = useApi(["get_bootstrap"], api.get_bootstrap).data?.seed?.system_apps ?? [];
  // Resolve from the client's own apps, the catalogue apps, and the system apps (U5 — Sada agents work in app-content/app-publish).
  const map = new Map<string, Loc>([
    ...system.map((a) => [a.id, a.name] as [string, Loc]),
    ...catalog.map((a) => [a.id, a.name] as [string, Loc]),
    ...apps.map((a) => [a.id, a.name] as [string, Loc]),
  ]);
  return (id: string): string => {
    const found = map.get(id);
    if (found) return loc(found, language);
    // Graceful fallback for ids with no app record (e.g. app-knowledge-hub).
    return id.replace(/^app-/, "").replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  };
}
