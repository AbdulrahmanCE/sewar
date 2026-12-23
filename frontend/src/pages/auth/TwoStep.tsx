import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, Checkbox } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";
import { useAuth, landingFor, ZEINA } from "@/contexts/AuthContext";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { CodeBoxes, ResendTimer } from "@/components/auth/AuthFields";
import { fill } from "@/lib/interpolate";

/** Two-step check (A1 §2) — only reached when 2FA is on. 123456 passes; 000000 is the wrong-code demo. */
export default function TwoStep() {
  const { t } = useApp();
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const [sp] = useSearchParams();
  const returnTo = sp.get("returnTo") || null;
  const [code, setCode] = useState("");
  const [err, setErr] = useState(false);
  const user = ZEINA; // the prototype only 2FA-gates Zeina
  const dest = "z•••@rihlat.sa";

  function verify() {
    if (code === "123456") { completeLogin(user); navigate(landingFor(user, returnTo)); }
    else setErr(true);
  }
  return (
    <AuthLayout pose="phone" bubble={t("bub_2fa")} title={t("auth_2fa_title")} helper={fill(t("auth_2fa_helper"), { dest })}>
      <div className="space-y-4">
        <CodeBoxes value={code} onChange={(v) => { setCode(v); setErr(false); }} error={err ? t("auth_bad_code") : undefined} />
        <ResendTimer onResend={() => {}} />
        <label className="flex items-center gap-2 text-sm"><Checkbox /> {t("auth_trust_device")}</label>
        <Button className="h-12 w-full" disabled={code.length < 6} onClick={verify}>{t("auth_verify")}</Button>
        <button onClick={() => {}} className="block w-full text-center text-sm text-primary hover:underline">{t("auth_use_another")}</button>
      </div>
    </AuthLayout>
  );
}
