import {
  LayoutDashboard, MonitorSmartphone, CreditCard, Store,
  ClipboardList, Coins, Receipt, LifeBuoy, FileCheck2, Sparkles, CalendarClock, Settings,
  User as UserIcon, Bell, ShieldCheck, Building2, type LucideIcon,
} from "lucide-react";

export interface NavItem { label_ar: string; label_en: string; to: string; icon: LucideIcon; permission?: string }
export interface ModuleConfig {
  key: string; label_ar: string; label_en: string; description_ar: string; description_en: string;
  icon: LucideIcon; route: string; nav: NavItem[];
}

/**
 * Sewar sidebar (Restructure R1 §2.1). Leaf modules have an empty `nav`; parents (Billing, AI Agents, Support)
 * list their children. The AppShell + Home grid read this. Role visibility via MODULE_ROLES in @/lib/rbac.
 */
export const MODULES: ModuleConfig[] = [
  { key: "overview", label_ar: "نظرة عامة", label_en: "Overview", description_ar: "ملخص حسابك وروابط سريعة", description_en: "Your account summary and quick links", icon: LayoutDashboard, route: "/overview", nav: [] },
  { key: "my_site", label_ar: "موقعي", label_en: "My Site", description_ar: "نظامك وخادمه ومن يصل إليه", description_en: "Your system, its server and who can access it", icon: MonitorSmartphone, route: "/my-site", nav: [] },
  // Implementation → "Senaiy Implementation" and Projects → "Sewar App Builder" now live as app tiles in the workspace (/system), not the sidebar (I1).
  {
    key: "billing", label_ar: "الفوترة", label_en: "Billing", description_ar: "الخطة والكوينات والمدفوعات", description_en: "Plan, coins and payments", icon: CreditCard, route: "/billing/plan",
    nav: [
      { label_ar: "الخطة", label_en: "Plan", to: "/billing/plan", icon: ClipboardList },
      { label_ar: "الكوينات", label_en: "Coins", to: "/billing/coins", icon: Coins },
      { label_ar: "المدفوعات", label_en: "Payments", to: "/billing/payments", icon: Receipt },
    ],
  },
  {
    key: "marketplace", label_ar: "السوق", label_en: "Marketplace", description_ar: "التطبيقات والوكلاء وكوبايلوت", description_en: "Apps, AI agents and Copilot", icon: Store, route: "/marketplace/apps",
    nav: [
      { label_ar: "التطبيقات", label_en: "Apps", to: "/marketplace/apps", icon: Store },
      { label_ar: "الذكاء الاصطناعي", label_en: "AI", to: "/marketplace/ai", icon: Sparkles },
    ],
  },
  {
    key: "support", label_ar: "المساعدة", label_en: "Help", description_ar: "الطلبات والجلسات وخطة الدعم", description_en: "Requests, sessions and support plan", icon: LifeBuoy, route: "/help/requests",
    nav: [
      { label_ar: "الطلبات", label_en: "Requests", to: "/help/requests", icon: LifeBuoy },
      { label_ar: "الجلسات", label_en: "Sessions", to: "/help/sessions", icon: CalendarClock },
      { label_ar: "خطة الدعم", label_en: "Support plan", to: "/help/support-plan", icon: FileCheck2 },
    ],
  },
  {
    key: "settings", label_ar: "الإعدادات", label_en: "Settings", description_ar: "حسابك وشركتك وطرق الدفع", description_en: "Your account, company and payment methods", icon: Settings, route: "/settings/profile",
    nav: [
      { label_ar: "الملف الشخصي", label_en: "Profile", to: "/settings/profile", icon: UserIcon },
      { label_ar: "الإشعارات", label_en: "Notifications", to: "/settings/notifications", icon: Bell },
      { label_ar: "الأمان", label_en: "Security", to: "/settings/security", icon: ShieldCheck },
      { label_ar: "الشركة", label_en: "Company", to: "/settings/company", icon: Building2, permission: "admin" },
      { label_ar: "طرق الدفع", label_en: "Payment methods", to: "/settings/payment-methods", icon: CreditCard, permission: "admin" },
    ],
  },
];
