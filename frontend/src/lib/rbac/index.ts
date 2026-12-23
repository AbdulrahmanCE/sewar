/**
 * RBAC. Sewar's console is operated by the client's account owner (full access). The only spec rule (§9.5) is
 * that "Start customizing" shows only for users allowed to customize — modeled as the `customize` action.
 * Frontend phase mocks this; the Backend phase wires real Frappe permissions.
 */
export type RoleKey = "owner" | "member";

export const ROLES: { key: RoleKey; label_ar: string; label_en: string }[] = [
  { key: "owner", label_ar: "مالك الحساب", label_en: "Account Owner" },
  { key: "member", label_ar: "عضو", label_en: "Member" },
];

/**
 * Portal access (A1 §4.2). The owner sees everything. An employee (member) only reaches their OWN account
 * settings in the portal (Profile / Notifications / Security live under `settings`); every other portal module
 * — Overview, Billing, Marketplace, Help, Settings → Company/Payment methods — needs "Can manage SolvFast
 * account" (owner). The Company / Payment-method items are additionally `permission: "admin"` gated in modules.ts.
 */
export const MODULE_ROLES: Record<string, RoleKey[]> = {
  settings: ["member"],
};

export function canAccessModule(role: RoleKey | undefined, moduleKey: string): boolean {
  if (!role) return false;
  if (role === "owner") return true;
  return (MODULE_ROLES[moduleKey] || []).includes(role);
}

/** Action check. Only the owner may customize/build/publish/hire; `super`-like bypass for owner. */
export function can(role: RoleKey | undefined, action: string): boolean {
  if (!role) return false;
  if (role === "owner") return true;
  return !/customize|build|publish|hire|grant|release|approve|admin/.test(action);
}
