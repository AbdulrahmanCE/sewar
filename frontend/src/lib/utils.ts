/** Merge Tailwind class names — the design system's own `cn` (clsx + tailwind-merge), re-exported for `@/lib/utils`. */
export { cn } from "@solvfast/ui";

/** Initials for an avatar fallback. */
export function initials(name?: string) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] || "") + (parts[1]?.[0] || "");
}
