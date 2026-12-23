import {
  Mail, Phone, Globe, Share2, Store, Users, Building2, Megaphone, Contact, Inbox, X,
  Sparkles, Wrench, Briefcase, Stethoscope, ShoppingBag, Plane, type LucideIcon,
} from "lucide-react";

/** Generic items use Lucide icons (full colour via currentColor). */
const ICONS: Record<string, LucideIcon> = {
  mail: Mail, phone: Phone, globe: Globe, "share-2": Share2, store: Store, users: Users,
  "building-2": Building2, megaphone: Megaphone, contact: Contact, inbox: Inbox, x: X,
  sparkles: Sparkles, wrench: Wrench, briefcase: Briefcase, stethoscope: Stethoscope,
  "shopping-bag": ShoppingBag, plane: Plane,
};

/**
 * I13 §3 — brand logos. Real SVG logos (simple-icons) are a follow-up; for now each brand shows as a full-colour
 * monogram tile in its brand colour — an honest prototype stand-in, never greyed.
 */
const BRANDS: Record<string, { bg: string; fg?: string; ch: string }> = {
  whatsapp: { bg: "#25D366", ch: "W" }, instagram: { bg: "#E1306C", ch: "I" },
  facebook: { bg: "#1877F2", ch: "f" }, tiktok: { bg: "#010101", ch: "♪" },
  snapchat: { bg: "#FFFC00", fg: "#000", ch: "S" }, x: { bg: "#000", ch: "𝕏" },
  stripe: { bg: "#635BFF", ch: "S" }, paypal: { bg: "#003087", ch: "P" },
  mada: { bg: "#84B740", ch: "م" }, tabby: { bg: "#3A2E6E", ch: "t" },
  tamara: { bg: "#F67F5A", ch: "t" }, googlecalendar: { bg: "#4285F4", ch: "G" },
  outlook: { bg: "#0078D4", ch: "O" }, quickbooks: { bg: "#2CA01C", ch: "qb" },
  zoho: { bg: "#E42527", ch: "Z" }, excel: { bg: "#217346", ch: "X" },
};

export default function OptIcon({ icon, brand, className = "h-5 w-5" }: { icon?: string; brand?: string; className?: string }) {
  if (brand && BRANDS[brand]) {
    const b = BRANDS[brand];
    return (
      <span className={`grid shrink-0 place-items-center rounded-md text-[11px] font-bold ${className}`} style={{ background: b.bg, color: b.fg ?? "#fff" }} aria-hidden="true">
        {b.ch}
      </span>
    );
  }
  const C = icon ? ICONS[icon] : undefined;
  return C ? <C className={`${className} text-muted-foreground`} aria-hidden="true" /> : null;
}
