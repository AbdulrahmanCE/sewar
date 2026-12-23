import { useState } from "react";
import { Card, CardContent, Button, Input, Label, Pill, Progress, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@solvfast/ui";
import { ExternalLink, Copy, HardDriveDownload, Download, Info, CircleCheck, Clock, UserCog } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { CustomDomain } from "@/components/site/CustomDomain";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { SECONDARY, DESTRUCTIVE } from "@/lib/buttons";

import { SYSTEM_BASE } from "@/lib/base";

/** My Site (R2 §1) — the client's own system: sign-in, addresses, users, server, team access, backups. */
export default function MySite() {
  const { t, language } = useApp();
  const site = useApi(["get_my_site"], api.get_my_site).data;
  const server = useApi(["get_server"], api.get_server).data?.server;
  const backupsRes = useApi(["get_backups"], api.get_backups, 1000).data;
  const access = useApi(["get_implementer_access"], api.get_implementer_access).data;
  const sub = useApi(["get_subscription"], api.get_subscription).data?.subscription;

  if (!site || !server || !sub) return null;
  const copy = (v: string) => { navigator.clipboard?.writeText(v); toast.success(t("copied")); };
  const usersCount = site.system.users_count ?? sub.client.users;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={t("site_title")} actions={
        <div className="flex items-center gap-3">
          <Button onClick={() => window.open(`${SYSTEM_BASE}/system`, "_blank")}><ExternalLink className="h-4 w-4" /> {t("open_my_system")}</Button>
        </div>
      } />

      {/* Sign-in (½) · Addresses (½) */}
      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-[16px] font-bold">{t("site_signin")}</h2>
          <Row k={t("site_account")} v={<span className="font-mono text-sm">{site.system.login_user}</span>} />
          <Row k={t("site_role")} v={loc(site.system.login_role, language)} />
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">{t("site_signin_page")}</span>
            <span className="flex items-center gap-2"><span className="font-mono text-sm">{site.system.signin_url}</span><Button variant="ghost" size="icon-sm" className="!rounded-lg" onClick={() => copy(site.system.signin_url)}><Copy className="h-4 w-4" /></Button></span>
          </div>
          <PasswordLink email={site.system.login_user} />
          <p className="text-xs text-muted-foreground">{t("site_password_note")}</p>
        </CardContent></Card>

        <Card><CardContent className="space-y-4 p-5">
          <h2 className="text-[16px] font-bold">{t("site_addresses")}</h2>
          <div className="rounded-lg border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm">{site.system.address}</span>
              <Button variant="ghost" size="icon-sm" className="!rounded-lg" onClick={() => copy(site.system.address)}><Copy className="h-4 w-4" /></Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t("site_system_addr_note")}</p>
          </div>
          <CustomDomain />
        </CardContent></Card>
      </div>

      {/* Users (½) · Server (½) */}
      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-[16px] font-bold">{t("site_users_title")}</h2>
          <div className="text-2xl font-bold">{fill(t("site_users_n"), { n: usersCount })}</div>
          <p className="text-sm text-muted-foreground">{t("site_users_managed")}</p>
          <Button variant="secondary" size="sm" onClick={() => window.open(`${SYSTEM_BASE}/system/apps/sayr-studio/members`, "_blank")}>{t("site_manage_users")} <ExternalLink className="h-4 w-4" /></Button>
        </CardContent></Card>

        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-[16px] font-bold">{t("server")}</h2>
          <Row k={t("name")} v={<span className="font-mono">{server.name}</span>} />
          <Row k={t("specs")} v={server.specs} />
          <Row k={t("country")} v={loc(server.country, language)} />
          <div>
            <div className="mb-1 flex justify-between text-sm"><span className="text-muted-foreground">{t("storage")}</span><span>{server.storage_used} {t("site_of")} {server.storage_total} GB</span></div>
            <Progress value={(server.storage_used / server.storage_total) * 100} />
          </div>
        </CardContent></Card>
      </div>

      {/* Implementation team access (full width) */}
      {access && <TeamAccess access={access} />}

      {/* Backups (full width) */}
      {backupsRes && <Backups backups={backupsRes.backups} left={backupsRes.manual_left_today} />}
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-4 text-sm"><span className="text-muted-foreground">{k}</span><span className="text-end font-medium">{v}</span></div>;
}

function PasswordLink({ email }: { email: string }) {
  const { t } = useApp();
  const [sent, setSent] = useState<string | null>(null);
  async function send() { const r = await api.send_password_link(); setSent(r.at); }
  if (sent) return <div className="rounded-lg bg-muted/50 p-3 text-sm">{fill(t("site_link_sent"), { email, at: sent })} <button className="font-medium text-primary hover:underline" onClick={send}>{t("site_send_again")}</button></div>;
  return <Button variant="secondary" size="sm" onClick={send}>{t("site_send_link")}</Button>;
}

type AccessLog = { datetime: string; person: string; action: { ar: string; en: string } };
function TeamAccess({ access }: { access: { enabled: boolean; person: string; until?: string; log: AccessLog[] } }) {
  const { t, language } = useApp();
  const [editDate, setEditDate] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [form, setForm] = useState(false);
  const [until, setUntil] = useState(access.until ?? "2026-12-15");
  const [grantUntil, setGrantUntil] = useState("2026-12-03");
  const [showAll, setShowAll] = useState(false);
  const person = access.person.split(" —")[0];
  const rows = access.log.slice(0, 5);

  return (
    <Card><CardContent className="space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[16px] font-bold">{t("site_team_access")}</h2>
        {!access.enabled && !form && <Button size="sm" onClick={() => setForm(true)}>{t("site_grant")}</Button>}
      </div>

      {access.enabled ? (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/15 text-primary"><UserCog className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <div className="font-medium">{person}</div>
              <div className="text-xs text-muted-foreground">{t("site_impl_engineer")}</div>
            </div>
            <Pill className="bg-success/15 text-success">{t("site_has_access")}</Pill>
            <span className="text-sm text-muted-foreground">{fill(t("site_until_date"), { date: access.until ?? "" })}</span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditDate((v) => !v)}>{t("site_change_date")}</Button>
              <Button variant="secondary" size="sm" className="!text-destructive" onClick={() => setConfirmRevoke(true)}>{t("site_revoke")}</Button>
            </div>
          </div>

          {editDate && (
            <div className="flex items-end gap-2 rounded-lg border border-border p-3">
              <div><Label>{t("site_until")}</Label><Input type="date" value={until} max="2027-02-01" onChange={(e) => setUntil(e.target.value)} /></div>
              <Button size="sm" onClick={async () => { await api.grant_implementer_access(until); setEditDate(false); toast.success(t("saved_toast")); }}>{t("save")}</Button>
            </div>
          )}
          <Dialog open={confirmRevoke} onOpenChange={setConfirmRevoke}>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>{t("site_revoke")}</DialogTitle></DialogHeader>
              <p className="text-sm text-muted-foreground">{fill(t("site_revoke_q2"), { person })}</p>
              <DialogFooter>
                <Button variant="secondary" onClick={() => setConfirmRevoke(false)}>{t("cancel")}</Button>
                <Button variant="destructive" onClick={async () => { await api.revoke_implementer_access(); setConfirmRevoke(false); }}>{t("site_revoke")}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Access log */}
          <div>
            <div className="mb-1 text-xs font-medium uppercase text-muted-foreground">{t("site_access_log")}</div>
            <table className="w-full text-sm">
              <thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="py-1.5 text-start font-medium">{t("site_log_when")}</th><th className="py-1.5 text-start font-medium">{t("site_log_what")}</th></tr></thead>
              <tbody>{rows.map((l, i) => <tr key={i} className="border-b border-border/60 last:border-0"><td className="py-1.5 pe-3 text-muted-foreground">{l.datetime}</td><td className="py-1.5">{loc(l.action, language)}{l.person ? ` · ${l.person}` : ""}</td></tr>)}</tbody>
            </table>
            {access.log.length > 5 && <Button variant="secondary" size="sm" className="mt-2" onClick={() => setShowAll(true)}>{t("show_all")}</Button>}
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{t("site_no_access")}</p>
          {form && (
            <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border p-3">
              <div><Label>{t("site_person")}</Label><Input readOnly value={person} className="w-48" /></div>
              <div><Label className="flex items-center gap-1.5">{t("site_until")}<TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button"><Info className="h-3.5 w-3.5 text-muted-foreground" /></button></TooltipTrigger><TooltipContent>{t("site_until_tip")}</TooltipContent></Tooltip></TooltipProvider></Label><Input type="date" value={grantUntil} max="2027-02-01" onChange={(e) => setGrantUntil(e.target.value)} /></div>
              <Button size="sm" disabled={!grantUntil} onClick={async () => { await api.grant_implementer_access(grantUntil); setForm(false); }}>{t("site_grant")}</Button>
            </div>
          )}
        </>
      )}

      {/* Full access log — popup */}
      <Dialog open={showAll} onOpenChange={setShowAll}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{t("site_access_log")}</DialogTitle></DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="py-1.5 text-start font-medium">{t("site_log_when")}</th><th className="py-1.5 text-start font-medium">{t("site_log_what")}</th></tr></thead>
              <tbody>{access.log.map((l, i) => <tr key={i} className="border-b border-border/60 last:border-0"><td className="py-1.5 pe-3 text-muted-foreground">{l.datetime}</td><td className="py-1.5">{loc(l.action, language)}{l.person ? ` · ${l.person}` : ""}</td></tr>)}</tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </CardContent></Card>
  );
}

function Backups({ backups, left }: { backups: { id: string; datetime: string; size: string; kind: string; by?: string; in_progress?: boolean }[]; left: number }) {
  const { t } = useApp();
  const anyProgress = backups.some((b) => b.in_progress);
  const typeLabel = (b: { kind: string }) => b.kind === "automatic" ? t("bk_automatic") : t("bk_manual");
  return (
    <Card><CardContent className="space-y-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[16px] font-bold">{t("backups")}</h2>
        {left > 0 && <Button variant="secondary" size="sm" onClick={async () => { await api.backup_now(); toast.success(t("site_backup_started")); }} disabled={anyProgress}><HardDriveDownload className="h-4 w-4" /> {t("back_up_now")}</Button>}
      </div>
      <p className="text-sm text-muted-foreground">{t("bk_explain2")}</p>
      <table className="w-full text-sm">
        <thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="py-1.5 text-start font-medium">{t("bk_when")}</th><th className="py-1.5 text-start font-medium">{t("bk_type")}</th><th className="py-1.5 text-start font-medium">{t("bk_size")}</th><th className="py-1.5" /></tr></thead>
        <tbody>{backups.map((b) => (
          <tr key={b.id} className="border-b border-border/60 last:border-0">
            <td className="py-2"><span className="flex items-center gap-2">{b.in_progress ? <Clock className="h-4 w-4 animate-pulse text-primary" /> : <CircleCheck className="h-4 w-4 text-success" />} {b.datetime}</span></td>
            <td className="py-2"><Pill className="bg-muted text-muted-foreground">{b.in_progress ? t("in_progress") : typeLabel(b)}</Pill></td>
            <td className="py-2 text-muted-foreground">{b.size}</td>
            <td className="py-2 text-end">{!b.in_progress && <Download className="inline h-4 w-4 cursor-pointer text-muted-foreground hover:text-foreground" onClick={() => toast.success(t("dv_downloaded"))} />}</td>
          </tr>
        ))}</tbody>
      </table>
    </CardContent></Card>
  );
}
