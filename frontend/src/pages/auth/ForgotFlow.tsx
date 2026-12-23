import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@solvfast/ui";
import { ChevronLeft } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { clearLoginFails } from "@/contexts/AuthContext";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { EmailField, PasswordField, CodeBoxes, ResendTimer, passwordValid } from "@/components/auth/AuthFields";

/** Forgot-password flow (A1 §2): /forgot → /forgot/code → /forgot/new → /forgot/done. Email is held across steps. */
export default function ForgotFlow() {
  const { t } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const step = pathname.endsWith("/code") ? "code" : pathname.endsWith("/new") ? "new" : pathname.endsWith("/done") ? "done" : "email";
  const [email, setEmail] = useState(() => sessionStorage.getItem("forgot_email") ?? "");
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState(false);
  const [pw, setPw] = useState(""); const [confirm, setConfirm] = useState("");

  if (step === "email") return (
    <AuthLayout pose="thinking" bubble={t("bub_forgot")} title={t("auth_forgot_title")} helper={t("auth_forgot_helper")}>
      <form onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem("forgot_email", email); navigate("/forgot/code"); }} className="space-y-4">
        <EmailField id="femail" label={t("auth_email")} value={email} onChange={setEmail} />
        <Button type="submit" className="h-12 w-full" disabled={!email.includes("@")}>{t("auth_send_code")}</Button>
        <button type="button" onClick={() => navigate("/signin")} className="flex w-full items-center justify-center gap-1 text-sm text-primary hover:underline"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t("auth_back_signin")}</button>
      </form>
    </AuthLayout>
  );

  if (step === "code") return (
    <AuthLayout pose="phone" bubble={t("bub_code")} title={t("auth_code_title")} helper={t("auth_code_helper")}>
      <div className="space-y-4">
        <CodeBoxes value={code} onChange={(v) => { setCode(v); setCodeErr(false); }} error={codeErr ? t("auth_bad_code") : undefined} />
        <ResendTimer onResend={() => {}} />
        <Button className="h-12 w-full" disabled={code.length < 6} onClick={() => { if (code === "123456") navigate("/forgot/new"); else setCodeErr(true); }}>{t("auth_continue")}</Button>
        <p className="text-center text-sm text-muted-foreground">{t("auth_wrong_email")} <button onClick={() => navigate("/forgot")} className="text-primary hover:underline">{t("auth_change_it")}</button></p>
      </div>
    </AuthLayout>
  );

  if (step === "new") {
    const match = pw.length > 0 && pw === confirm;
    return (
      <AuthLayout pose="shield" bubble={t("bub_newpass")} title={t("auth_newpass_title")} helper={t("auth_newpass_helper")}>
        <form onSubmit={(e) => { e.preventDefault(); clearLoginFails(email); navigate("/forgot/done"); }} className="space-y-4">
          <PasswordField id="np" label={t("auth_new_password")} value={pw} onChange={setPw} rules />
          <PasswordField id="nc" label={t("auth_confirm")} value={confirm} onChange={setConfirm} error={confirm && !match ? t("auth_mismatch") : undefined} />
          <Button type="submit" className="h-12 w-full" disabled={!passwordValid(pw) || !match}>{t("auth_save_password")}</Button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout pose="thumbs_up" bubble={t("bub_changed")} title={t("auth_changed_title")} helper={t("auth_changed_helper")}>
      <Button className="h-12 w-full" onClick={() => { const e = email; sessionStorage.removeItem("forgot_email"); navigate(`/signin?email=${encodeURIComponent(e)}`); }}>{t("auth_signin_btn")}</Button>
    </AuthLayout>
  );
}
