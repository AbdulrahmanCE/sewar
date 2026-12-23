import { useState } from "react";
import { Card, CardContent, Button, Input, Label, Switch, Pill } from "@solvfast/ui";
import { ShieldCheck, Eye, EyeOff, Monitor, Smartphone, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/layouts/PageHeader";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import type { SessionInfo, SecuritySettings } from "@/data/types";

/** Settings → Security (P1 §3.3) — password, two-factor, login alerts, active sessions. */
export default function Security() {
  const { t } = useApp();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const data = useApi(["get_settings"], api.get_settings).data;
  const [sec, setSec] = useState<SecuritySettings | null>(null);
  if (!data) return null;
  const s = sec ?? data.security;
  const update = (patch: Partial<typeof s>) => { const next = { ...s, ...patch }; setSec(next); void api.set_security(patch); };

  return (
    <div className="w-full p-4 md:p-6 space-y-5">
      <PageHeader title={t("set_security")} />

      <PasswordCard google={s.provider === "google"} />

      {/* Two-factor */}
      <Card><CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <div><div className="flex items-center gap-2 font-medium"><ShieldCheck className="h-4 w-4 text-primary" /> {t("set_2fa")}</div><p className="text-xs text-muted-foreground">{t("set_2fa_d")}</p></div>
          <Switch checked={s.two_factor} onCheckedChange={(v) => update({ two_factor: !!v })} aria-label={t("set_2fa")} />
        </div>
        {s.two_factor && (
          <div className="inline-flex rounded-lg border border-border p-0.5">
            {(["email", "whatsapp"] as const).map((m) => <button key={m} onClick={() => update({ two_factor_method: m })} className={`rounded-md px-3 py-1.5 text-sm ${s.two_factor_method === m ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground"}`}>{t(m === "email" ? "set_ch_email" : "set_ch_whatsapp")}</button>)}
          </div>
        )}
      </CardContent></Card>

      {/* Login alerts */}
      <Card><CardContent className="flex items-center justify-between gap-2 p-5">
        <div><div className="font-medium">{t("set_login_alerts")}</div><p className="text-xs text-muted-foreground">{t("set_login_alerts_d")}</p></div>
        <Switch checked={s.login_alerts} onCheckedChange={(v) => update({ login_alerts: !!v })} aria-label={t("set_login_alerts")} />
      </CardContent></Card>

      {/* Active sessions */}
      <Card><CardContent className="space-y-3 p-5">
        <h2 className="text-[16px] font-bold">{t("set_sessions")}</h2>
        <div className="divide-y divide-border">
          {s.sessions.map((ss) => <SessionRow key={ss.id} s={ss} />)}
        </div>
        {s.sessions.some((x) => !x.current) && (
          <Button variant="text" className="!text-destructive" onClick={async () => { await api.sec_sign_out_others(); logout(); toast.success(t("auth_signedout_title")); navigate("/signin?bye=1"); }}>{t("set_sign_out_others")}</Button>
        )}
      </CardContent></Card>
    </div>
  );
}

function SessionRow({ s }: { s: SessionInfo }) {
  const { t } = useApp();
  const Icon = /iphone|android/i.test(s.device) ? Smartphone : Monitor;
  return (
    <div className="flex flex-wrap items-center gap-3 py-3">
      <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">{s.browser} · {s.device} {s.current && <Pill className="bg-success/15 text-success">{t("set_this_device")}</Pill>}</div>
        <div className="text-xs text-muted-foreground">{s.city} · {s.at}</div>
      </div>
      {!s.current && <Button variant="secondary" size="sm" onClick={async () => { await api.sec_sign_out_session(s.id); toast.success(t("set_signed_out")); }}><LogOut className="h-4 w-4" /> {t("set_sign_out")}</Button>}
    </div>
  );
}

function PasswordCard({ google }: { google: boolean }) {
  const { t } = useApp();
  const [mode, setMode] = useState<"closed" | "change" | "forgot">("closed");
  const [cur, setCur] = useState(""); const [nw, setNw] = useState(""); const [conf, setConf] = useState("");
  const [code, setCode] = useState(""); const [showCur, setShowCur] = useState(false); const [showNew, setShowNew] = useState(false);
  const forgot = mode === "forgot";
  const codeOk = !forgot || code === "123456";
  const valid = codeOk && nw.length >= 8 && nw === conf && (forgot || cur.length > 0);
  const reset = () => { setMode("closed"); setCur(""); setNw(""); setConf(""); setCode(""); };

  const Pw = ({ id, label, value, onChange, show, setShow }: { id: string; label: string; value: string; onChange: (v: string) => void; show: boolean; setShow: (v: boolean) => void }) => (
    <div className="space-y-1.5"><Label htmlFor={id}>{label}</Label>
      <div className="relative"><Input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} className="pe-10" />
        <button type="button" onClick={() => setShow(!show)} aria-label={t(show ? "hide" : "show")} className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
    </div>
  );

  return (
    <Card><CardContent className="space-y-3 p-5">
      <h2 className="text-[16px] font-bold">{t("set_password")}</h2>
      {google ? (
        <p className="text-sm text-muted-foreground">{t("set_google_signin")}</p>
      ) : mode === "closed" ? (
        <Button variant="secondary" size="sm" onClick={() => setMode("change")}>{t("set_change_password")}</Button>
      ) : (
        <div className="max-w-sm space-y-3">
          {!forgot && <>
            <Pw id="pw-cur" label={t("set_current_password")} value={cur} onChange={setCur} show={showCur} setShow={setShowCur} />
            <button type="button" onClick={() => setMode("forgot")} className="text-xs text-primary hover:underline">{t("set_forgot_password")}</button>
          </>}
          {forgot && <div className="space-y-1.5"><Label htmlFor="pw-code">{t("set_email_code")}</Label><Input id="pw-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="••••••" /><p className="text-xs text-muted-foreground">{t("set_code_sent")}</p></div>}
          <Pw id="pw-new" label={t("set_new_password")} value={nw} onChange={setNw} show={showNew} setShow={setShowNew} />
          <p className="text-xs text-muted-foreground">{t("set_pw_rules")}</p>
          <div className="space-y-1.5"><Label htmlFor="pw-conf">{t("set_confirm_password")}</Label><Input id="pw-conf" type={showNew ? "text" : "password"} value={conf} onChange={(e) => setConf(e.target.value)} /></div>
          <div className="flex gap-2">
            <Button size="sm" disabled={!valid} onClick={() => { reset(); toast.success(t("set_password_updated")); }}>{t("set_update_password")}</Button>
            <Button size="sm" variant="text" onClick={reset}>{t("cancel")}</Button>
          </div>
        </div>
      )}
    </CardContent></Card>
  );
}
