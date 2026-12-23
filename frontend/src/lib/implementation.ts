import type { Loc } from "@/data/types";

/** Implementation items (S2 §2) — one list, each item carrying the phases of ITS type; status is computed. */
export type ImplItemType = "setup" | "app" | "legacy" | "integration" | "golive";
export type PhaseStatus = "ns" | "ip" | "done";
export interface PhaseDef { key: string; label: Loc; owner: "client" | "team" }

const L = (ar: string, en: string): Loc => ({ ar, en });

/** The phases per item type (§2.2). "Your answers"/"Your details"/"Your sign-off"/"Checklist" are the client's part. */
export const PHASES: Record<ImplItemType, PhaseDef[]> = {
  setup: [
    { key: "answers", label: L("إجاباتك", "Your answers"), owner: "client" },
    { key: "setup", label: L("الإعداد", "Setup"), owner: "team" },
    { key: "ready", label: L("جاهز", "Ready"), owner: "team" },
  ],
  app: [
    { key: "answers", label: L("إجاباتك", "Your answers"), owner: "client" },
    { key: "config", label: L("الضبط", "Configuration"), owner: "team" },
    { key: "testing", label: L("الاختبار", "Testing"), owner: "team" },
    { key: "training", label: L("التدريب", "Training"), owner: "team" },
    { key: "golive", label: L("الانطلاق", "Go-live"), owner: "team" },
  ],
  legacy: [
    { key: "mapping", label: L("المطابقة", "Mapping"), owner: "team" },
    { key: "test_transfer", label: L("نقل تجريبي", "Test transfer"), owner: "team" },
    { key: "signoff", label: L("اعتمادك", "Your sign-off"), owner: "client" },
    { key: "final_transfer", label: L("النقل النهائي", "Final transfer"), owner: "team" },
  ],
  integration: [
    { key: "details", label: L("تفاصيلك", "Your details"), owner: "client" },
    { key: "connection", label: L("الربط", "Connection"), owner: "team" },
    { key: "testing", label: L("الاختبار", "Testing"), owner: "team" },
    { key: "golive", label: L("الانطلاق", "Go-live"), owner: "team" },
  ],
  golive: [
    { key: "checklist", label: L("قائمة التحقّق", "Checklist"), owner: "client" },
    { key: "launch", label: L("الإطلاق", "Launch"), owner: "team" },
  ],
};

export type ItemStatus = "not_started" | "your_turn" | "with_team" | "done";
export function itemStatus(type: ImplItemType, phases: PhaseStatus[]): ItemStatus {
  const defs = PHASES[type];
  if (phases.every((p) => p === "done")) return "done";
  if (phases.every((p) => p === "ns")) return "not_started";
  const i = phases.findIndex((p) => p !== "done");
  return defs[i]?.owner === "client" ? "your_turn" : "with_team";
}

export const GROUP_ORDER: { key: string; types: ImplItemType[] }[] = [
  { key: "setup", types: ["setup"] },
  { key: "apps", types: ["app"] },
  { key: "data", types: ["legacy"] },
  { key: "integrations", types: ["integration"] },
  { key: "golive", types: ["golive"] },
];
