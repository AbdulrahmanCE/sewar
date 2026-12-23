/**
 * I7 §2 — the Connectors catalogue (business systems) and Channels, for the implementation workspace and the
 * live Sayr Studio → Connectors page. Each connector carries a fixed level (stored here, read from config);
 * its price comes from SaaS Pricing Management via connectionPrice(level) — never typed on a screen.
 */
import type { Loc, ConnLevel } from "@/data/types";

const L = (ar: string, en: string): Loc => ({ ar, en });

export interface Connector {
  key: string;
  name: Loc;
  does: Loc;              // what it does, in plain words
  level: ConnLevel;
  initial: string;       // the logo tile letter (real logos ship later)
  color: string;         // tile background
}

/** Business-system connectors — §2.1 level table. */
export const CONNECTORS: Connector[] = [
  { key: "webform", name: L("نموذج ويب", "Web form"), does: L("استقبِل النماذج من موقعك", "Receive forms from your website"), level: "simple", initial: "W", color: "#0EA5E9" },
  { key: "email_notify", name: L("إشعار بريد", "Email notification"), does: L("أرسِل إشعارًا بالبريد", "Send an email notification"), level: "simple", initial: "@", color: "#6366F1" },
  { key: "stripe", name: L("سترايب", "Stripe"), does: L("مدفوعات البطاقات", "Take card payments"), level: "medium", initial: "S", color: "#635BFF" },
  { key: "paypal", name: L("باي بال", "PayPal"), does: L("مدفوعات باي بال", "PayPal payments"), level: "medium", initial: "P", color: "#003087" },
  { key: "sadad", name: L("سداد", "SADAD"), does: L("فواتير سداد", "SADAD bill payments"), level: "advanced", initial: "س", color: "#00833F" },
  { key: "gosi", name: L("التأمينات (GOSI)", "GOSI"), does: L("مزامنة بيانات الموظفين", "Sync employee records"), level: "advanced", initial: "G", color: "#0F766E" },
  { key: "zatca", name: L("هيئة الزكاة (ZATCA)", "ZATCA"), does: L("الفوترة الإلكترونية المعتمدة", "Accredited e-invoicing"), level: "complex", initial: "Z", color: "#1D4ED8" },
  { key: "eta", name: L("مصلحة الضرائب (ETA)", "ETA"), does: L("الفوترة الإلكترونية (مصر)", "E-invoicing (Egypt)"), level: "complex", initial: "E", color: "#B45309" },
];
export const connectorByKey = (key: string): Connector | undefined => CONNECTORS.find((c) => c.key === key);

export interface Channel { key: string; name: Loc; does: Loc; initial: string; color: string }
/** Channels — included, no price; connecting is signing in to the client's own account. */
export const CHANNELS: Channel[] = [
  { key: "whatsapp", name: L("واتساب", "WhatsApp"), does: L("راسِل العملاء على واتساب", "Message customers on WhatsApp"), initial: "W", color: "#25D366" },
  { key: "email", name: L("البريد", "Email"), does: L("أرسِل واستقبِل البريد", "Send and receive email"), initial: "@", color: "#6366F1" },
  { key: "instagram", name: L("إنستغرام", "Instagram"), does: L("رسائل إنستغرام", "Instagram messages"), initial: "I", color: "#E1306C" },
  { key: "sms", name: L("الرسائل النصية", "SMS"), does: L("رسائل نصية قصيرة", "Text messages"), initial: "#", color: "#64748B" },
];
