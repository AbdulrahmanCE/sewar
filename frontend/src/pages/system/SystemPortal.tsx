import { useState } from "react";
import { Card, CardContent, Button, Input, Label } from "@solvfast/ui";
import { StatusChip } from "@/components/StatusChip";
import { useApp } from "@/contexts/AppContext";

/** The Rihlat customer portal (Phase 9 §4.4) — a branded sign-in; a test account shows that customer's own requests. */
const CUSTOMERS: Record<string, { name: string; requests: { id: string; country: string; stage: string }[] }> = {
  "saad.test@rihlat.sa": { name: "Saad", requests: [
    { id: "VISA-1042", country: "France", stage: "submitted" },
    { id: "VISA-1051", country: "Japan", stage: "in_review" },
  ] },
  "lama.test@rihlat.sa": { name: "Lama", requests: [
    { id: "VISA-1043", country: "Italy", stage: "approved" },
  ] },
};

export default function SystemPortal() {
  const { t, language } = useApp();
  const isAr = language === "ar";
  const [email, setEmail] = useState("");
  const [signedIn, setSignedIn] = useState<string | null>(null);
  const cust = signedIn ? CUSTOMERS[signedIn] : null;

  if (cust) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
        <h1 className="text-xl font-bold">{isAr ? `طلبات ${cust.name}` : `${cust.name}'s requests`}</h1>
        <p className="text-sm text-muted-foreground">{isAr ? "ترى طلباتك فقط." : "You only see your own requests."}</p>
        <div className="space-y-2">
          {cust.requests.map((r) => (
            <Card key={r.id}><CardContent className="flex items-center justify-between gap-2 p-4">
              <span className="font-mono text-sm">{r.id} · {r.country}</span>
              <StatusChip lifecycle="review_request" value={r.stage} />
            </CardContent></Card>
          ))}
        </div>
        <Button variant="secondary" size="sm" onClick={() => { setSignedIn(null); setEmail(""); }}>{isAr ? "تسجيل الخروج" : "Sign out"}</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 p-6 pt-16">
      <div className="text-center">
        <h1 className="text-xl font-bold">{isAr ? "بوابة طلبات التأشيرات" : "Visa Requests Portal"}</h1>
        <p className="text-sm text-muted-foreground">{isAr ? "رحلات" : "Rihlat Travel"} · rihlat.solvfast.com/portal</p>
      </div>
      <Card><CardContent className="space-y-3 p-5">
        <div className="space-y-1.5">
          <Label htmlFor="pe">{t("email")}</Label>
          <Input id="pe" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="saad.test@rihlat.sa" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pp">{t("password")}</Label>
          <Input id="pp" type="password" placeholder="••••••••" />
        </div>
        <Button className="w-full" disabled={!CUSTOMERS[email.trim()]} onClick={() => setSignedIn(email.trim())}>{t("login")}</Button>
        <p className="text-xs text-muted-foreground">{isAr ? "جرّب: saad.test@rihlat.sa" : "Try: saad.test@rihlat.sa"}</p>
      </CardContent></Card>
    </div>
  );
}
