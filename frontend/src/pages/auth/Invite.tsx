import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Input, Label } from "@solvfast/ui";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/contexts/AuthContext";
import * as api from "@/services/api";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { PasswordField, GoogleButton, passwordValid } from "@/components/auth/AuthFields";
import { fill } from "@/lib/interpolate";

/** Join your team (A1 §2) — an invited employee sets a name + password (or Google) and lands in the Workspace. */
export default function Invite() {
  const { t } = useApp();
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const { token = "" } = useParams();
  const company = useApi(["get_billing_settings"], api.get_billing_settings).data?.company?.name ?? "Rihlat Travel";
  const [name, setName] = useState("New Teammate");
  const [pw, setPw] = useState(""); const [confirm, setConfirm] = useState("");
  const inviter = "Zeina"; const email = "new@rihlat.sa";
  void token;
  const match = pw.length > 0 && pw === confirm;

  function join() {
    completeLogin({ id: "new", name: name.trim() || "New Teammate", email, role: "member", portal: false });
    toast.success(fill(t("auth_welcome_toast"), { company }));
    navigate("/system");
  }
  return (
    <AuthLayout pose="pointing" bubble={t("bub_join")} title={fill(t("auth_join_title"), { inviter, company })} helper={t("auth_join_helper")}>
      <div className="space-y-4">
        <div className="space-y-1.5"><Label htmlFor="iname">{t("auth_name")}</Label><Input id="iname" value={name} onChange={(e) => setName(e.target.value)} className="h-12" /></div>
        <div className="space-y-1.5"><Label htmlFor="iemail">{t("auth_email")}</Label><Input id="iemail" value={email} readOnly disabled dir="ltr" className="h-12" /></div>
        <GoogleButton label={t("auth_google")} onClick={join} />
        <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" /> {t("auth_or")} <span className="h-px flex-1 bg-border" /></div>
        <PasswordField id="ipw" label={t("auth_create_password")} value={pw} onChange={setPw} rules />
        <PasswordField id="ic" label={t("auth_confirm")} value={confirm} onChange={setConfirm} error={confirm && !match ? t("auth_mismatch") : undefined} />
        <Button className="h-12 w-full" disabled={!passwordValid(pw) || !match} onClick={join}>{fill(t("auth_join_btn"), { company })}</Button>
      </div>
    </AuthLayout>
  );
}
