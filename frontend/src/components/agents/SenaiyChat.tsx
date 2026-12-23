import { useState } from "react";
import { Card, CardContent, Button, Input } from "@solvfast/ui";
import { PageHeader } from "@/components/layouts/PageHeader";
import { useApp } from "@/contexts/AppContext";

/** A simple mock requirements chat with Senaiy — shared by Request modification + Request a custom agent. */
export function SenaiyChat({ title, backTo }: { title: string; backTo: string }) {
  const { t } = useApp();
  const [msgs, setMsgs] = useState<{ role: "user" | "senaiy"; text: string }[]>([]);
  const [draft, setDraft] = useState("");
  function send() {
    const text = draft.trim();
    if (!text) return;
    setMsgs((m) => [...m, { role: "user", text }, { role: "senaiy", text: t("ag_senaiy_reply") }]);
    setDraft("");
  }
  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={title} backTo={backTo} />
      <Card className="mx-auto flex max-h-[32rem] w-full max-w-2xl flex-col">
        <CardContent className="flex flex-1 flex-col gap-3 p-4">
          <div className="min-h-[12rem] flex-1 space-y-2 overflow-auto">
            {msgs.length === 0 && <p className="text-sm text-muted-foreground">{t("ag_chat_placeholder")}</p>}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-end" : "text-start"}>
                <span className={`inline-block rounded-lg px-3 py-1.5 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{m.text}</span>
              </div>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("ag_chat_placeholder")} aria-label={t("ag_chat_placeholder")} />
            <Button type="submit">{t("ag_send")}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
