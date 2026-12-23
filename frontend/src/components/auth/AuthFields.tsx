import { useEffect, useState } from "react";
import { Input, Label } from "@solvfast/ui";
import { Eye, EyeOff, Check } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useApp } from "@/contexts/AppContext";

/** A 48px password field with a show/hide eye, an inline error, and optional live-ticking rules (A1 §1). */
// Frosted input box (A1d §3.6): 50px, radius 12px, white-70% (light) / white-6% (dark) fill + soft blur, 1px
// border, brand focus border + glow, red on error.
const BOX = "h-[50px] !rounded-xl border backdrop-blur-sm !bg-white/70 dark:!bg-white/[.06] !border-black/10 dark:!border-white/[.12] focus-visible:!border-primary focus-visible:ring-2 focus-visible:ring-primary/25";

export function PasswordField({ id, label, value, onChange, error, rules, placeholder }: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string; rules?: boolean; placeholder?: string;
}) {
  const { t } = useApp();
  const [show, setShow] = useState(false);
  const checks = [
    { ok: value.length >= 8, label: t("auth_rule_len") },
    { ok: /[a-zA-Z]/.test(value), label: t("auth_rule_letter") },
    { ok: /[0-9]/.test(value), label: t("auth_rule_number") },
  ];
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} dir="ltr"
          placeholder={placeholder ?? t("auth_ph_password")} className={`${BOX} pe-10 ${error ? "!border-destructive" : ""}`} aria-invalid={!!error} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? t("auth_hide") : t("auth_show")}
          className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      {rules && (
        <ul className="mt-1 space-y-0.5">
          {checks.map((c) => (
            <li key={c.label} className={`flex items-center gap-1.5 text-xs ${c.ok ? "text-success" : "text-muted-foreground"}`}>
              <Check className={`h-3.5 w-3.5 ${c.ok ? "opacity-100" : "opacity-30"}`} /> {c.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
/** Are all three password rules met? */
export const passwordValid = (v: string) => v.length >= 8 && /[a-zA-Z]/.test(v) && /[0-9]/.test(v);

/** A 48px email field with label above + inline error. */
export function EmailField({ id, label, value, onChange, error }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string }) {
  const { t } = useApp();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="email" value={value} onChange={(e) => onChange(e.target.value)} dir="ltr" placeholder={t("auth_ph_email")} className={`${BOX} ${error ? "!border-destructive" : ""}`} aria-invalid={!!error} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** A 6-box verification code with a 60s resend timer. `123456` is valid, `000000` is the wrong-code demo. */
export function CodeBoxes({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div className="space-y-1.5">
      <InputOTP maxLength={6} value={value} onChange={onChange} dir="ltr">
        <InputOTPGroup className="gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className="h-12 w-11 rounded-lg text-lg" />)}
        </InputOTPGroup>
      </InputOTP>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** A resend link that re-arms after 60s (A1 §2). */
export function ResendTimer({ onResend }: { onResend: () => void }) {
  const { t } = useApp();
  const [left, setLeft] = useState(60);
  useEffect(() => { if (left <= 0) return; const h = setInterval(() => setLeft((n) => (n > 0 ? n - 1 : 0)), 1000); return () => clearInterval(h); }, [left]);
  if (left > 0) return <p className="text-xs text-muted-foreground">{t("auth_resend_in").replace("{n}", String(left))}</p>;
  return <button type="button" onClick={() => { onResend(); setLeft(60); }} className="text-xs text-primary hover:underline">{t("auth_resend")}</button>;
}

/** "Continue with Google" (A1d §3.4) — a white button, dark text, the official coloured G; 50px, radius 12px. */
export function GoogleButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick}
      className="flex h-[50px] w-full items-center justify-center gap-2.5 rounded-xl border border-black/10 bg-white text-sm font-medium text-[#1b1330] shadow-sm transition-colors hover:bg-neutral-50">
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
        <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
        <path fill="#EA4335" d="M12 4.75c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.46 14.97.5 12 .5A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 4.75 12 4.75Z" />
      </svg>
      {label}
    </button>
  );
}
