/**
 * Central logo registry — resolve a `logo_key` to an imported image. Delivery items, packages, marketplace items,
 * system apps and future projects reference a key here, so adding an app is just: drop the PNG in src/assets/catalog
 * (or src/assets/system) and add a line below. `appLogo(key)` returns the image URL or undefined (→ a placeholder).
 */
// Suite / system marks
import servefast from "@/assets/system/servefast.png";
import sada from "@/assets/system/sada.png";
import saqr from "@/assets/system/saqr.png";
import sayr from "@/assets/system/sayr.png";
import senaiy from "@/assets/system/senaiy.png";
import daleel from "@/assets/system/daleel.png";
import sewar from "@/assets/sewar-logo.png";
import solvfast from "@/assets/solvfast-logo.png";
// ServeFast apps
import crm from "@/assets/catalog/crm.png";
import ticketManagement from "@/assets/catalog/ticket-management.png";
import serviceManagement from "@/assets/catalog/service-management.png";
import omnichannel from "@/assets/catalog/omnichannel.png";
// Sada apps
import contentManagement from "@/assets/catalog/content-management.png";
import publishManagement from "@/assets/catalog/publish-management.png";
// Add-ons / modules
import hrm from "@/assets/catalog/hrm.png";
import inventoryProcurement from "@/assets/catalog/inventory-procurement.png";
import contractManagement from "@/assets/catalog/contract-management.png";
import assetManagement from "@/assets/catalog/asset-management.png";
import accountingManagement from "@/assets/catalog/accounting-management.png";
import quotation from "@/assets/catalog/quotation.png";
import payroll from "@/assets/catalog/payroll.png";
import complai from "@/assets/catalog/complai.png";
import rihla from "@/assets/catalog/rihla.png";
// Saqr package apps
import saqrBi from "@/assets/catalog/saqr-bi.png";
import mizan from "@/assets/catalog/mizan.png";
import marsad from "@/assets/catalog/marsad.png";
import hawkama from "@/assets/catalog/hawkama.png";
import boslah from "@/assets/catalog/boslah.png";
// Industry solutions (products)
import carefast from "@/assets/catalog/carefast.png";
import constructfast from "@/assets/catalog/constructfast.png";
import hotelsWave from "@/assets/catalog/hotels-wave.png";
import hajj from "@/assets/catalog/hajj.png";
import eventfast from "@/assets/catalog/eventfast.png";
import estatefast from "@/assets/catalog/estatefast.png";
import shipfast from "@/assets/catalog/shipfast.png";
import innovationos from "@/assets/catalog/innovationos.png";
import lawfast from "@/assets/catalog/lawfast.png";
import learnfast from "@/assets/catalog/learnfast.png";
import orderfast from "@/assets/catalog/orderfast.png";

export const LOGOS: Record<string, string> = {
  servefast, sada, saqr, sayr, senaiy, sewar, solvfast, daleel,
  crm, "ticket-management": ticketManagement, "service-management": serviceManagement, omnichannel,
  "content-management": contentManagement, "publish-management": publishManagement,
  hrm, "inventory-procurement": inventoryProcurement, "contract-management": contractManagement,
  "asset-management": assetManagement, "accounting-management": accountingManagement,
  quotation, payroll, complai, rihla,
  "saqr-bi": saqrBi, mizan, marsad, hawkama, boslah,
  carefast, constructfast, "hotels-wave": hotelsWave, hajj, eventfast, estatefast, shipfast,
  innovationos, lawfast, learnfast, orderfast,
};

export const appLogo = (key?: string): string | undefined => (key ? LOGOS[key] : undefined);

/** Resolve an app id (e.g. "app-crm", "app-knowledge-hub") to its logo image (R6 §1 — Works-in chips). */
const APP_LOGO_ALIAS: Record<string, string> = { "app-knowledge-hub": "daleel" };
export const appIdLogo = (appId: string): string | undefined =>
  LOGOS[APP_LOGO_ALIAS[appId] ?? appId.replace(/^app-/, "")];

/**
 * Integration brand marks — recognizable brand-coloured tiles used until the real PNG logos are supplied.
 * Replace with real logos by adding them to src/assets and pointing the delivery item's `logo_key` here.
 */
export const INTEGRATION_MARKS: Record<string, { initial: string; bg: string; fg: string }> = {
  "dl-stripe": { initial: "S", bg: "#635BFF", fg: "#ffffff" },
  "dl-twilio": { initial: "T", bg: "#F22F46", fg: "#ffffff" },
  "dl-mailchimp": { initial: "M", bg: "#FFE01B", fg: "#241C15" },
  "dl-hyperpay": { initial: "H", bg: "#1A2B88", fg: "#ffffff" },
  "dl-whatsapp": { initial: "W", bg: "#25D366", fg: "#ffffff" },
  "dl-zoho": { initial: "Z", bg: "#E42527", fg: "#ffffff" },
  "dl-ms365": { initial: "M", bg: "#D83B01", fg: "#ffffff" },
  "dl-gcal": { initial: "G", bg: "#4285F4", fg: "#ffffff" },
  "dl-nafath": { initial: "ن", bg: "#1F7A5A", fg: "#ffffff" },
  "dl-paymob": { initial: "P", bg: "#1A1F71", fg: "#ffffff" },
  "dl-tap": { initial: "T", bg: "#0A1B3F", fg: "#ffffff" },
  "dl-telegram": { initial: "T", bg: "#229ED9", fg: "#ffffff" },
  "dl-gmail": { initial: "M", bg: "#EA4335", fg: "#ffffff" },
  "dl-outlook": { initial: "O", bg: "#0078D4", fg: "#ffffff" },
  "dl-quickbooks": { initial: "Q", bg: "#2CA01C", fg: "#ffffff" },
  "dl-xero": { initial: "X", bg: "#13B5EA", fg: "#ffffff" },
  "dl-absher": { initial: "أ", bg: "#0B6E4F", fg: "#ffffff" },
  "dl-slack": { initial: "S", bg: "#4A154B", fg: "#ffffff" },
  "dl-hubspot": { initial: "H", bg: "#FF7A59", fg: "#ffffff" },
  "dl-salesforce": { initial: "S", bg: "#00A1E0", fg: "#ffffff" },
};
