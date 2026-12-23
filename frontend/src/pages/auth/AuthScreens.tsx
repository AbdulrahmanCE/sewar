import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@solvfast/ui";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { fill } from "@/lib/interpolate";

/** A simple one-action auth result screen. */
function Simple({ pose, bubble, title, helper, action, onAction, secondary, onSecondary }: {
  pose: Parameters<typeof AuthLayout>[0]["pose"]; bubble: string; title: string; helper?: string;
  action: string; onAction: () => void; secondary?: string; onSecondary?: () => void;
}) {
  return (
    <AuthLayout pose={pose} bubble={bubble} title={title} helper={helper}>
      <div className="space-y-3">
        <Button className="h-12 w-full" onClick={onAction}>{action}</Button>
        {secondary && <Button variant="text" className="w-full" onClick={onSecondary}>{secondary}</Button>}
      </div>
    </AuthLayout>
  );
}

export function SessionExpired() {
  const { t } = useApp(); const navigate = useNavigate(); const [sp] = useSearchParams();
  const returnTo = sp.get("returnTo");
  return <Simple pose="shield" bubble={t("bub_session")} title={t("auth_session_title")} helper={t("auth_session_helper")}
    action={t("auth_signin_btn")} onAction={() => navigate(`/signin${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`)} />;
}

export function Locked() {
  const { t } = useApp(); const navigate = useNavigate();
  return <Simple pose="shield" bubble={t("bub_locked")} title={t("auth_locked_title")} helper={t("auth_locked_helper")} action={t("auth_reset_pass")} onAction={() => navigate("/forgot")} />;
}

export function InviteExpired() {
  const { t } = useApp(); const navigate = useNavigate();
  return <Simple pose="thinking" bubble={t("bub_invexp")} title={t("auth_invexp_title")} helper={t("auth_invexp_helper")} action={t("auth_go_signin")} onAction={() => navigate("/signin")} />;
}

/** No access to an area (A1 §4.2) — names the area, offers Request access + Go back. */
export function NoAccess() {
  const { t, language } = useApp(); const navigate = useNavigate(); const [sp] = useSearchParams();
  const [sent, setSent] = useState(false);
  const area = sp.get("area") ?? "";
  const company = useApi(["get_billing_settings"], api.get_billing_settings).data?.company?.name ?? "Rihlat Travel";
  const AREA: Record<string, string> = language === "ar"
    ? { overview: "نظرة عامة", billing: "الفوترة", subscription: "الفوترة", marketplace: "السوق", support: "المساعدة", settings: "الإعدادات", my_site: "موقعي", build: "منشئ التطبيقات", implementation: "تنفيذ سيناي" }
    : { overview: "Overview", billing: "Billing", subscription: "Billing", marketplace: "Marketplace", support: "Help", settings: "Settings", my_site: "My Site", build: "App Builder", implementation: "Senaiy Implementation" };
  const areaName = AREA[area] ?? area;
  async function request() {
    await api.create_request({ subject: { ar: `طلب صلاحية: ${areaName}`, en: `Access request: ${areaName}` }, category: "access", type: "permission_problem", what: { ar: `طلب صلاحية للوصول إلى ${areaName}`, en: `Requesting access to ${areaName}` } });
    setSent(true);
  }
  return (
    <AuthLayout pose="thinking" bubble={t("bub_noaccess")} title={fill(t("auth_noaccess_short"), { area: areaName })} helper={sent ? t("auth_request_sent_h") : fill(t("auth_noaccess_helper"), { company })}>
      <div className="space-y-3">
        {sent
          ? <Button className="h-12 w-full" onClick={() => navigate("/system")}>{t("auth_go_workspace")}</Button>
          : <Button className="h-12 w-full" onClick={request}>{t("auth_request_access")}</Button>}
        <Button variant="text" className="w-full" onClick={() => navigate("/system")}>‹ {t("auth_go_back")}</Button>
      </div>
    </AuthLayout>
  );
}
