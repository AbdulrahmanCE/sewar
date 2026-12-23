import { useState } from "react";
import { Card, CardContent, Button, Pill } from "@solvfast/ui";
import { Check, Info } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { loc } from "@/lib/format";
import { CHANNELS } from "@/lib/implementation/connectors";

/** Channels module (I7 §2.1) — included, no price; connecting is signing in to the client's own account. */
export default function ChannelsPage() {
  const { t, language } = useApp();
  const [connected, setConnected] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">{t("i7_channels_title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("i7_channels_sub")}</p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t("i7_channel_fees")}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {CHANNELS.map((c) => (
          <Card key={c.key}><CardContent className="flex items-center gap-3 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-sm font-bold text-white" style={{ background: c.color }}>{c.initial}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 font-medium">{loc(c.name, language)}<Pill className="bg-success/15 text-success">{t("i7_included")}</Pill></div>
              <div className="text-xs text-muted-foreground">{loc(c.does, language)}</div>
            </div>
            {connected[c.key]
              ? <Pill className="bg-success/15 text-success"><Check className="me-1 inline h-3 w-3" /> {t("i7_connected")}</Pill>
              : <Button size="sm" variant="secondary" onClick={() => { setConnected((p) => ({ ...p, [c.key]: true })); toast.success(t("i7_connected")); }}>{t("i7_sign_in")}</Button>}
          </CardContent></Card>
        ))}
      </div>
    </div>
  );
}
