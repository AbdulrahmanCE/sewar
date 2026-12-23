import { useState } from "react";
import { Card, CardContent, Switch } from "@solvfast/ui";
import { Smartphone, Mail, MessageCircle, Receipt, Rocket, Sparkles, LifeBuoy, Hammer, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import type { NotificationSettings } from "@/data/types";

const CHANNELS: { key: keyof NotificationSettings["channels"]; icon: LucideIcon; label: string }[] = [
  { key: "inapp", icon: Smartphone, label: "set_ch_inapp" },
  { key: "email", icon: Mail, label: "set_ch_email" },
  { key: "whatsapp", icon: MessageCircle, label: "set_ch_whatsapp" },
];
const CATEGORIES: { key: keyof NotificationSettings["categories"]; icon: LucideIcon; label: string; desc: string }[] = [
  { key: "billing", icon: Receipt, label: "sup_cat_billing", desc: "set_cat_billing_d" },
  { key: "implementation", icon: Rocket, label: "set_cat_impl", desc: "set_cat_impl_d" },
  { key: "ai", icon: Sparkles, label: "set_cat_ai", desc: "set_cat_ai_d" },
  { key: "help", icon: LifeBuoy, label: "set_cat_help", desc: "set_cat_help_d" },
  { key: "builder", icon: Hammer, label: "set_cat_builder", desc: "set_cat_builder_d" },
];

/** Settings → Notifications (P1 §3.2) — channels + per-category toggles with channel chips. */
export default function Notifications() {
  const { t } = useApp();
  const data = useApi(["get_settings"], api.get_settings).data;
  const [n, setN] = useState<NotificationSettings | null>(null);
  if (!data) return null;
  const notif = n ?? data.notifications;
  const hasMobile = !!data.profile.mobile;
  const save = (next: NotificationSettings) => { setN(next); void api.set_notifications(next); };

  const setChannel = (k: keyof NotificationSettings["channels"], on: boolean) => save({ ...notif, channels: { ...notif.channels, [k]: on } });
  const setCat = (k: keyof NotificationSettings["categories"], on: boolean) => save({ ...notif, categories: { ...notif.categories, [k]: { ...notif.categories[k], on } } });
  const toggleCatChannel = (k: keyof NotificationSettings["categories"], ch: string) => {
    const cur = notif.categories[k].channels;
    const channels = cur.includes(ch) ? cur.filter((c) => c !== ch) : [...cur, ch];
    save({ ...notif, categories: { ...notif.categories, [k]: { ...notif.categories[k], channels } } });
  };

  return (
    <div className="w-full p-4 md:p-6 space-y-5">
      <PageHeader title={t("set_notifications")} />

      {/* Channels */}
      <div className="grid gap-4 sm:grid-cols-3">
        {CHANNELS.map((c) => {
          const disabled = c.key === "whatsapp" && !hasMobile;
          return (
            <Card key={c.key}><CardContent className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-medium"><c.icon className="h-4 w-4 text-primary" /> {t(c.label)}</span>
                <Switch checked={notif.channels[c.key]} disabled={disabled} onCheckedChange={(v) => setChannel(c.key, !!v)} aria-label={t(c.label)} />
              </div>
              {disabled && <p className="text-xs text-warning">{t("set_whatsapp_need_mobile")}</p>}
            </CardContent></Card>
          );
        })}
      </div>

      {/* Categories */}
      <Card><CardContent className="divide-y divide-border p-0">
        {CATEGORIES.map((c) => {
          const cat = notif.categories[c.key];
          return (
            <div key={c.key} className="flex flex-wrap items-center gap-3 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><c.icon className="h-[18px] w-[18px]" /></span>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{t(c.label)}</div>
                <div className="text-xs text-muted-foreground">{t(c.desc)}</div>
                {cat.on && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {/* Only channels enabled above are selectable here; a channel turned off disappears. */}
                    {CHANNELS.filter((ch) => notif.channels[ch.key]).map((ch) => {
                      const on = cat.channels.includes(ch.key);
                      return <button key={ch.key} onClick={() => toggleCatChannel(c.key, ch.key)} className={`rounded-full border px-2.5 py-0.5 text-[11px] ${on ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}>{t(ch.label)}</button>;
                    })}
                  </div>
                )}
              </div>
              <Switch checked={cat.on} onCheckedChange={(v) => setCat(c.key, !!v)} aria-label={t(c.label)} />
            </div>
          );
        })}
      </CardContent></Card>
    </div>
  );
}
