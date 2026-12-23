import { useState } from "react";
import { Button, Input, Pill } from "@solvfast/ui";
import { Globe, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { StatusChip } from "@/components/StatusChip";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { SECONDARY, DESTRUCTIVE } from "@/lib/buttons";

/**
 * One domain component (S2 §1.1), used by Overview's Custom Domain card and My Site's "Your own domain". All state
 * comes from the record (`custom_domain.status`), so connecting in one place shows the same state in the other.
 */
export function CustomDomain() {
  const { t } = useApp();
  const cd = useApi(["get_my_site"], api.get_my_site).data?.custom_domain;
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  if (!cd) return null;
  const copy = (v: string) => { navigator.clipboard?.writeText(v); toast.success(t("copied")); };

  if (cd.status === "active") {
    return (
      <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a href={`https://${cd.domain}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-mono text-primary hover:underline">{cd.domain} <ExternalLink className="h-3.5 w-3.5" /></a>
          <StatusChip lifecycle="custom_domain" value="active" />
        </div>
        {confirmRemove ? (
          <div className="flex items-center gap-2"><span className="text-muted-foreground">{t("site_remove_q")}</span><Button size="sm" variant="secondary" className="text-destructive" onClick={async () => { await api.remove_domain(); setConfirmRemove(false); }}>{t("confirm")}</Button><Button size="sm" variant="ghost" onClick={() => setConfirmRemove(false)}>{t("cancel")}</Button></div>
        ) : <Button size="sm" variant="secondary" className="!text-destructive" onClick={() => setConfirmRemove(true)}>{t("site_remove")}</Button>}
      </div>
    );
  }

  if (cd.status === "waiting_dns") {
    return (
      <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono">{cd.domain}</span><StatusChip lifecycle="custom_domain" value="waiting_dns" /></div>
        <p className="text-xs text-muted-foreground">{t("site_add_record")}</p>
        {([["Type", cd.cname.type], ["Name", cd.cname.name], ["Value", cd.cname.value]] as const).map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-2"><span className="text-muted-foreground">{k}</span><span className="flex items-center gap-2"><span className="font-mono">{v}</span><Button variant="ghost" size="icon-sm" className="!rounded-lg" onClick={() => copy(v)}><Copy className="h-3.5 w-3.5" /></Button></span></div>
        ))}
        <Button size="sm" variant="secondary" loading={busy} onClick={async () => { setBusy(true); await api.refresh_domains(); setBusy(false); toast.success(t("site_connected")); }}>{t("site_check_connection")}</Button>
      </div>
    );
  }

  // not connected
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <div className="text-sm font-medium">{t("site_own_domain")}</div>
      <p className="text-xs text-muted-foreground">{t("site_own_domain_hint")}</p>
      <div className="flex gap-2">
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="app.rihlat.sa" onKeyDown={(e) => { if (e.key === "Enter" && value.trim()) api.connect_domain(value.trim()); }} />
        <Button size="sm" disabled={!value.trim()} onClick={async () => { await api.connect_domain(value.trim()); toast.success(t("ov_domain_connecting")); }}><Globe className="h-4 w-4" /> {t("site_connect_domain")}</Button>
      </div>
    </div>
  );
}
