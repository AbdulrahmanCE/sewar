/** Countries + cities for onboarding, from the country-state-city library (all countries, with flags). */
import { Country, City } from "country-state-city";

export interface Geo { code: string; name: string; flag: string; dial: string }
let _countries: Geo[] | null = null;
export function allCountries(): Geo[] {
  if (_countries) return _countries;
  _countries = Country.getAllCountries().map((c) => ({ code: c.isoCode, name: c.name, flag: c.flag, dial: `+${c.phonecode.replace(/^\+/, "")}` }));
  return _countries;
}
export const countryByCode = (code?: string): Geo | undefined => (code ? allCountries().find((c) => c.code === code) : undefined);
// VAT by country where we price locally; the rest default to 0 (shown as "VAT 0%").
const VAT: Record<string, number> = { SA: 0.15, AE: 0.05, EG: 0.14, BH: 0.10, OM: 0.05, QA: 0.0, KW: 0.0, JO: 0.16 };
export const vatFor = (code?: string): number => VAT[code ?? ""] ?? 0;
const CURRENCY: Record<string, string> = { SA: "SAR", AE: "AED", EG: "EGP", BH: "BHD", OM: "OMR", QA: "QAR", KW: "KWD", JO: "JOD" };
// Countries outside our priced markets show prices in USD (O7 §5.4).
export const currencyFor = (code?: string): string => CURRENCY[code ?? ""] ?? "USD";

// FX for display only (O11 §7.1) — SAR per 1 unit of the currency. Prototype constants; the offer math stays in SAR.
export const FX: Record<string, number> = { SAR: 1, AED: 1.0209, EGP: 0.0779, BHD: 9.95, OMR: 9.74, QAR: 1.03, KWD: 12.2, JOD: 5.29, USD: 3.75 };
/** Convert a SAR amount to the given currency for display. */
export const toCurrency = (sar: number, code: string): number => Math.round((sar / (FX[code] ?? 1)) * 100) / 100;

export function citiesOf(code?: string): string[] {
  if (!code) return [];
  return City.getCitiesOfCountry(code)?.map((c) => c.name) ?? [];
}

/** The country's first IANA time zone (the library has no per-city zone). Correct for every single-zone market. */
export function tzFor(code?: string): string | undefined {
  if (!code) return undefined;
  return Country.getCountryByCode(code)?.timezones?.[0]?.zoneName;
}
