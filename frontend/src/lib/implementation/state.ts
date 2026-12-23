/** Seed builders for the implementation workspace state (I5 / I10). */
import type { ImplState, ImplPaidItem } from "@/data/types";
import { IMPL_PLAN } from "./plan";

const key = (app: string, module: string) => `${app}:${module}`;

/** A brand-new client: nothing done, cursor at the very first module. */
export function freshImpl(): ImplState {
  return {
    current_app: "sayr-studio",
    current_module: "org_units",
    done: [],
    skipped: [],
    records: {},
    config: {},
    started: false,
    plan_seen: false,
    phase1_done: false,
    phase1_systems: [],
    low_credit_warned: false,
    review: { status: "pending" },
    expert_requests: {},
    items: [],
  };
}

/** The demo "Connections and data" items (I10 §6). No prices — connecting and moving data is free; our team only
 * steps in via booked team hours. Stripe connected · ZATCA not added (so no item) · old booking "our team is on it"
 * (REQ-1045) · Organizations + Contacts move at publish (Contacts shows the teal sample banner). */
function demoItems(crmKey: string): ImplPaidItem[] {
  return [
    { id: "ii-stripe", kind: "connection", name: { ar: "سترايب", en: "Stripe" }, provider_key: "stripe", status: "connected", created_at: 0 },
    { id: "ii-booking", kind: "connection", name: { ar: "نظام الحجز القديم", en: "Our old booking system" }, status: "team_on_it", request_id: "REQ-1045", session_date: "2026-11-10 10:00", created_at: 0 },
    { id: "ii-orgs", kind: "data", name: { ar: "نقل المؤسسات", en: "Organizations import" }, status: "moves_at_publish", app: crmKey, module: "organizations", rows: 320, created_at: 0 },
    { id: "ii-contacts", kind: "data", name: { ar: "نقل جهات الاتصال", en: "Contacts import" }, status: "moves_at_publish", app: crmKey, module: "contacts", rows: 487, created_at: 0 },
  ];
}

/** The demo workspace (I13 §7.1) — opens in phase 1; after "Build my first version" phase 2 starts at Sayr ›
 *  Organization Units with every setup module freshly drafted. Nothing is pre-done/skipped. */
export function demoImpl(): ImplState {
  const sayr = IMPL_PLAN[0];
  // A few Sayr Studio records so each app's Configuration pickers have real options to choose from.
  const rec = (names: string[]) => names.map((name, i) => ({ id: `seed-${name}-${i}`, created_at: 0, source: "screen" as const, data: { name } }));
  // I13 §7.2 — no "Sample" rows: DATA modules open empty with a message; the only marker is Draft.
  const records = {
    "sayr-studio:life_cycles": rec(["Standard", "Fast-track"]),
    "sayr-studio:sla_policies": rec(["Gold (1h / 1d)", "Standard (4h / 3d)"]),
    "sayr-studio:routing": rec(["Default routing", "By channel"]),
  };
  return {
    current_app: sayr.key,
    current_module: sayr.steps[0].key,
    done: [],
    skipped: [],
    records,
    config: {},
    started: true,
    plan_seen: true,
    phase1_done: false,  // open the demo in phase 1 (get-to-know-you) for review; set true to open in phase 2
    phase1_systems: [],
    low_credit_warned: false,
    review: { status: "pending" },
    expert_requests: {},
    items: demoItems(IMPL_PLAN[1].key),
    old_data_answer: "spreadsheets",
  };
}
