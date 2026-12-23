import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Checkbox } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";
import { useAuth, landingFor, ZEINA } from "@/contexts/AuthContext";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { EmailField, PasswordField, GoogleButton } from "@/components/auth/AuthFields";

export default function SignIn() {
  const { t } = useApp();
  const { login, completeLogin } = useAuth();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const returnTo = sp.get("returnTo");
  const fromSignOut = sp.get("bye") === "1";
  const [email, setEmail] = useState(sp.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);

  async function go(r: Awaited<ReturnType<typeof login>>) {
    if (r.status === "ok") navigate(landingFor(r.user, returnTo));
    else if (r.status === "needs_2fa") navigate(`/signin/verify?returnTo=${encodeURIComponent(returnTo ?? "")}`);
    else if (r.status === "invite") navigate(`/invite/${r.token}`);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await go(await login(email || "you@example.com", password)); } finally { setBusy(false); }
  }
  function google() { completeLogin(ZEINA); navigate(landingFor(ZEINA, returnTo)); }

  return (
    <AuthLayout
      pose={fromSignOut ? "wave" : "pointing"}
      bubble={fromSignOut ? t("bub_signedout") : t("bub_signin")}
      title={t("auth_signin_title")} helper={t("auth_signin_helper")}>
      {/* §2 spacing: Google 24px below helper → or 20 → email 20 → fields 16 → keep-row 16 → Sign in 24 → link 16 */}
      <form onSubmit={submit}>
        <GoogleButton label={t("auth_google")} onClick={google} />
        <div className="mt-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" /> {t("auth_or")} <span className="h-px flex-1 bg-border" /></div>
        <div className="mt-5"><EmailField id="email" label={t("auth_email")} value={email} onChange={setEmail} /></div>
        <div className="mt-4"><PasswordField id="password" label={t("auth_password")} value={password} onChange={setPassword} /></div>
        <div className="mt-4 flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={keep} onCheckedChange={(v) => setKeep(!!v)} /> {t("auth_keep")}</label>
          <Link to="/forgot" className="text-sm text-primary hover:underline">{t("auth_forgot")}</Link>
        </div>
        <Button type="submit" className="mt-6 h-[50px] w-full" disabled={busy || !email || !password}>{t("auth_signin_btn")}</Button>
        <p className="mt-4 text-center text-sm text-muted-foreground">{t("auth_new_to")} <Link to="/start" className="text-primary hover:underline">{t("auth_get_started")}</Link></p>
      </form>
    </AuthLayout>
  );
}
