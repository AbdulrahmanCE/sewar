import { useState } from "react";
import { Card, CardContent, Button } from "@solvfast/ui";
import { MapPin, Phone, Mail } from "lucide-react";
import { useApp } from "@/contexts/AppContext";

/** The Rihlat public website (R5 §7.3) — a branded homepage with real sections, styled in Rihlat's identity. */
const PAGES = [
  { ar: "الرئيسية", en: "Home" }, { ar: "العروض", en: "Offers" }, { ar: "الوجهات", en: "Destinations" },
  { ar: "من نحن", en: "About" }, { ar: "تواصل معنا", en: "Contact" },
];
const OFFERS = [
  { ar: "إسطنبول · 5 ليالٍ", en: "Istanbul · 5 nights", price: "2,450", sub: { ar: "طيران وفندق 4 نجوم", en: "Flight + 4-star hotel" } },
  { ar: "المالديف · شهر عسل", en: "Maldives · honeymoon", price: "8,900", sub: { ar: "7 ليالٍ بفيلا مائية", en: "7 nights, water villa" } },
  { ar: "باقة العمرة", en: "Umrah package", price: "1,700", sub: { ar: "نقل وإقامة وبرنامج", en: "Transport, stay, program" } },
];
const DESTS = [
  { ar: "إسطنبول", en: "Istanbul" }, { ar: "دبي", en: "Dubai" }, { ar: "المالديف", en: "Maldives" },
  { ar: "القاهرة", en: "Cairo" }, { ar: "لندن", en: "London" }, { ar: "طوكيو", en: "Tokyo" },
];

export default function SystemSite() {
  const { language } = useApp();
  const isAr = language === "ar";
  const [active, setActive] = useState(0);
  const page = PAGES[active].en;
  const show = (p: string) => active === 0 || page === p;

  return (
    <div className="mx-auto w-full max-w-5xl p-4 md:p-6">
      <nav className="mb-6 flex flex-wrap items-center gap-1 border-b border-border pb-3">
        <span className="me-auto font-bold text-primary">{isAr ? "رحلات" : "Rihlat"}</span>
        {PAGES.map((p, i) => (
          <button key={i} onClick={() => setActive(i)} className={`rounded-lg px-3 py-1.5 text-sm ${active === i ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted"}`}>
            {isAr ? p.ar : p.en}
          </button>
        ))}
      </nav>

      <div className="space-y-8">
        {active === 0 && (
          <div className="rounded-2xl bg-gradient-to-br from-primary/15 to-transparent p-10 text-center">
            <h1 className="text-3xl font-bold">{isAr ? "كل رحلة، مسار واحد." : "Every journey, one path."}</h1>
            <p className="mx-auto mt-2 max-w-md text-muted-foreground">{isAr ? "نخطّط رحلتك من أول فكرة إلى آخر لحظة." : "We plan your trip from the first idea to the last moment."}</p>
            <Button className="mt-4" onClick={() => setActive(1)}>{isAr ? "تصفّح العروض" : "Browse offers"}</Button>
          </div>
        )}

        {show("Offers") && (
          <section>
            <h2 className="mb-3 text-xl font-bold">{isAr ? "أحدث العروض" : "Latest offers"}</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {OFFERS.map((o, i) => (
                <Card key={i}><CardContent className="space-y-1 p-5">
                  <div className="font-semibold">{isAr ? o.ar : o.en}</div>
                  <div className="text-sm text-muted-foreground">{isAr ? o.sub.ar : o.sub.en}</div>
                  <div className="pt-1 font-bold text-primary">{isAr ? `من ${o.price} ر.س` : `from SAR ${o.price}`}</div>
                </CardContent></Card>
              ))}
            </div>
          </section>
        )}

        {show("Destinations") && (
          <section>
            <h2 className="mb-3 text-xl font-bold">{isAr ? "الوجهات" : "Destinations"}</h2>
            <div className="flex flex-wrap gap-2">
              {DESTS.map((d, i) => <span key={i} className="flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-sm"><MapPin className="h-3.5 w-3.5 text-primary" /> {isAr ? d.ar : d.en}</span>)}
            </div>
          </section>
        )}

        {show("About") && (
          <section>
            <h2 className="mb-3 text-xl font-bold">{isAr ? "من نحن" : "About"}</h2>
            <p className="max-w-2xl text-sm text-muted-foreground">{isAr ? "رحلات وكالة سفر سعودية تصمّم رحلات مخصّصة للأفراد والمجموعات، بخبرة محلية وشراكات عالمية." : "Rihlat is a Saudi travel agency designing tailored trips for individuals and groups, with local expertise and global partners."}</p>
          </section>
        )}

        {show("Contact") && (
          <section>
            <h2 className="mb-3 text-xl font-bold">{isAr ? "تواصل معنا" : "Contact"}</h2>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-primary" /> +966 11 234 5678</div>
              <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-primary" /> hello@rihlat.sa</div>
              <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {isAr ? "الرياض، السعودية" : "Riyadh, Saudi Arabia"}</div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
