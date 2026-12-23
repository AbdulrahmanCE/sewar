import { useState } from "react";
import { Input, Label, Checkbox, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@solvfast/ui";
import { CreditCard, HelpCircle, Lock } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { detectBrand, luhn, formatNumber, cvcLen, methodsFor, BRANDS, lookupBin, type Brand } from "@/lib/onboarding/payments";
import { faceStyle, Chip, Contactless, NetworkLogo } from "./cardFace";

export interface CardState { node: React.ReactNode; valid: boolean; brand: Brand; digits: string; last4: string; exp: string; bank?: string }

/** A small brand badge (placeholder until real SVG logos ship in src/assets/payments). */
function BrandBadge({ brand, dim }: { brand: Brand; dim?: boolean }) {
  if (brand === "unknown") return null;
  const b = BRANDS[brand];
  return <span className={`inline-grid h-6 min-w-[2.5rem] place-items-center rounded px-1.5 text-[10px] font-bold text-white ${dim ? "opacity-40 grayscale" : ""}`} style={{ background: b.color }}>{b.label}</span>;
}

/** The O11 §8 card form: a live card preview, brand detection, the country's method logos, and the saved-card line. */
export function useCardForm(countryCode?: string, hideSave = false): CardState {
  const { t, language } = useApp();
  const [num, setNum] = useState(""); const [exp, setExp] = useState(""); const [cvc, setCvc] = useState("");
  const [name, setName] = useState(""); const [save, setSave] = useState(true); const [flip, setFlip] = useState(false);

  const digits = num.replace(/\D/g, "");
  const brand = detectBrand(digits);
  const bin = lookupBin(digits);
  const fs = faceStyle(bin.tier, bin.network);
  const faceKey = `${bin.tier}-${bin.network}`;
  const txt = fs.dark ? "text-[#1C1C1C]" : "text-white";
  const sub = fs.dark ? "text-black/55" : "text-white/70";
  const formatted = formatNumber(num, brand);
  const fmtExp = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
  const [mm, yy] = exp.split("/");
  const expValid = !!mm && !!yy && Number(mm) >= 1 && Number(mm) <= 12 && Number(`20${yy}`) * 100 + Number(mm) >= 2026 * 100 + 11;
  const valid = luhn(digits) && expValid && cvc.length === cvcLen(brand) && name.trim().length > 0 && (hideSave || save);
  const methods = methodsFor(countryCode);

  const node = (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-3">
        {/* live card preview — face styled from the BIN (network/bank/tier), crossfading as it's detected */}
        <div className="[perspective:1000px]">
          <div className={`onb-card3d relative mx-auto h-[210px] w-[340px] max-w-full ${flip ? "flipped" : ""}`}>
            <div key={faceKey} className={`onb-card-face onb-card-xfade overflow-hidden rounded-2xl p-5 shadow-lg ${txt}`} style={{ background: fs.gradient }}>
              <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_0%,rgba(255,255,255,.22),transparent_50%)]" />
              {fs.texture && <div className={`absolute inset-0 ${fs.texture === "brushed" ? "onb-tex-brushed" : "onb-tex-carbon"}`} />}
              <div className="relative flex items-start justify-between">
                <span className="text-sm font-bold tracking-tight">{bin.bank ?? " "}</span>
                <Contactless dark={fs.dark} />
              </div>
              <div className="relative mt-2"><Chip dark={fs.dark} /></div>
              <div className="relative mt-3 font-mono text-lg tracking-widest" style={{ textShadow: fs.dark ? "0 1px 0 rgba(255,255,255,.4)" : "0 1px 1px rgba(0,0,0,.35)" }}>{formatted || "•••• •••• •••• ••••"}</div>
              {bin.type && <div className={`relative mt-0.5 text-[10px] font-bold uppercase tracking-widest ${sub}`}>{bin.type === "debit" ? t("pay_debit") : t("pay_credit")}</div>}
              <div className="relative mt-3 flex items-end justify-between" style={{ textShadow: fs.dark ? "0 1px 0 rgba(255,255,255,.4)" : "0 1px 1px rgba(0,0,0,.3)" }}>
                <div className="min-w-0 flex-1">
                  <div className={`text-[10px] ${sub}`}>{language === "ar" ? "الاسم" : "CARD HOLDER"}</div>
                  <div className="truncate text-xs font-medium uppercase">{name || "—"}</div>
                </div>
                <div className="px-2 text-end">
                  <div className={`text-[10px] ${sub}`}>{language === "ar" ? "الانتهاء" : "EXPIRES"}</div>
                  <div className="text-xs font-medium">{exp || "MM/YY"}</div>
                </div>
                <div className="shrink-0"><NetworkLogo network={bin.network} dark={fs.dark} /></div>
              </div>
            </div>
            <div className="onb-card-face onb-card-back overflow-hidden rounded-2xl shadow-lg" style={{ background: fs.gradient }}>
              <div className="mt-6 h-9 w-full bg-black/70" />
              <div className="mt-4 px-5"><div className="flex h-9 items-center justify-end rounded bg-white px-3 font-mono text-sm text-black">{cvc || "•••"}</div></div>
              <div className="mt-4 flex justify-end px-5"><NetworkLogo network={bin.network} dark={fs.dark} /></div>
            </div>
          </div>
        </div>

        {/* fields */}
        <div className="space-y-1.5">
          <Label htmlFor="cf-num">{t("pay_card_number")}</Label>
          <div className="relative">
            <Input id="cf-num" value={formatted} onChange={(e) => setNum(e.target.value)} inputMode="numeric" placeholder="1234 5678 9012 3456" className="pe-16" />
            <span className="absolute end-2 top-1/2 -translate-y-1/2"><BrandBadge brand={brand} /></span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5"><Label htmlFor="cf-exp" className="flex h-5 items-center whitespace-nowrap">{t("pay_expiry")}</Label><Input id="cf-exp" value={exp} onChange={(e) => setExp(fmtExp(e.target.value))} placeholder="MM/YY" inputMode="numeric" /></div>
          <div className="space-y-1.5"><Label htmlFor="cf-cvc" className="flex h-5 items-center gap-1 whitespace-nowrap">{t("pay_cvc")}<Tooltip><TooltipTrigger asChild><button type="button"><HelpCircle className="h-3.5 w-3.5 text-muted-foreground" /></button></TooltipTrigger><TooltipContent>{t("pay_cvc_tip")}</TooltipContent></Tooltip></Label>
            <Input id="cf-cvc" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, cvcLen(brand)))} onFocus={() => setFlip(true)} onBlur={() => setFlip(false)} inputMode="numeric" placeholder="123" /></div>
        </div>
        <div className="space-y-1.5"><Label htmlFor="cf-name">{t("pay_name_on_card")}</Label><Input id="cf-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={language === "ar" ? "الاسم على البطاقة" : "Name on card"} /></div>

        {/* accepted methods — greyed until the brand is detected */}
        <div className="flex flex-wrap items-center gap-1.5">
          {methods.map((m) => <BrandBadge key={m} brand={m} dim={brand !== m} />)}
          <CreditCard className="h-4 w-4 text-muted-foreground/40" />
        </div>

        {/* saved-card line — only for the onboarding default card; hidden when adding a card in Settings */}
        {!hideSave && (
          <label className="flex items-start gap-2 text-xs text-muted-foreground">
            <Checkbox checked={save} onCheckedChange={(v) => setSave(!!v)} className="mt-0.5" /> {t("pay_save_card")}
          </label>
        )}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="h-3.5 w-3.5" /> {t("pay_secure")}</div>
      </div>
    </TooltipProvider>
  );

  return { node, valid, brand, digits, last4: digits.slice(-4), exp, bank: bin.bank };
}
