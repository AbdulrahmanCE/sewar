import { useEffect, useRef } from "react";
import { Avatar, AvatarFallback, Button, cn } from "@solvfast/ui";
import { PanelLeftClose, PanelLeftOpen, X, Check } from "lucide-react";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import Composer from "@/components/implementation/Composer";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { initials } from "@/lib/utils";

export interface ChatBtn { id: string; label: string; variant?: "default" | "secondary" | "ghost" | "outline"; onClick: () => void }
export interface ChatChip { id: string; label: string; onClick: () => void }
export interface ChatMsg {
  id: string;
  role: "agent" | "client" | "divider";
  text?: string;
  sub?: string;
  chips?: ChatChip[];
  buttons?: ChatBtn[];
  renderRich?: () => React.ReactNode;
  used?: boolean;       // a single-use message that has been consumed
  usedText?: string;    // the static "✓ …" line shown after use
}

export default function ChatPanel({ moduleIndex, totalModules, messages, collapsed, onToggleCollapse, composerChip, onClearChip, onSend, onAttach, inputDisabled, disabledNode, topChip, width, headerSub }: {
  moduleIndex: number; totalModules: number;
  messages: ChatMsg[]; collapsed: boolean; onToggleCollapse: () => void;
  composerChip: string | null; onClearChip: () => void;
  onSend: (text: string) => void; onAttach: (file: File) => void;
  inputDisabled?: boolean; disabledNode?: React.ReactNode;
  topChip?: React.ReactNode;
  width?: number; headerSub?: string;   // B11 — the resizable width + the current app label (muted)
}) {
  const { t } = useApp();
  const { user } = useAuth();
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);
  // I12 §4.2 — a credential pasted into the chat is never sent; the secure field is the only way.
  const looksLikeKey = (v: string) => /\b(sk_|AKIA|xox[abp]-|ghp_)/.test(v) || /^[A-Za-z0-9_\-]{32,}$/.test(v.trim());

  if (collapsed) {
    return (
      <div className="flex w-12 shrink-0 flex-col items-center border-e border-border bg-card/60 py-3">
        <button onClick={onToggleCollapse} aria-label={t("iw_expand_chat")} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><PanelLeftOpen className="h-5 w-5 rtl:rotate-180" /></button>
        <SenaiyMark className="mt-3 h-6 w-6" />
      </div>
    );
  }


  return (
    <div className="flex shrink-0 flex-col border-e border-border bg-background" style={width ? { width } : undefined}>
      {/* Header — the Implementation Consultant (Senaiy) + the current app (muted), then the module counter + collapse */}
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-card"><SenaiyMark className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-sm font-semibold">{t("iw_consultant")}</div>
          {headerSub && <div className="truncate text-[11px] text-muted-foreground">{headerSub}</div>}
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">{t("iw_module_of").replace("{n}", String(moduleIndex)).replace("{total}", String(totalModules))}</span>
        <button onClick={onToggleCollapse} aria-label={t("iw_collapse_chat")} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><PanelLeftClose className="h-4 w-4 rtl:rotate-180" /></button>
      </div>

      {topChip && <div className="border-b border-border px-3 py-2">{topChip}</div>}

      {/* Messages */}
      <div className="sf-noscroll min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        {messages.map((m) => <Message key={m.id} m={m} initials={initials(user?.name)} />)}
        <div ref={endRef} />
      </div>

      {/* Composer (I13 §1 — the shared glass composer) */}
      <div className="border-t border-border p-3">
        {composerChip && (
          <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/5 px-2 py-1 text-xs text-primary">
            <span className="truncate">{composerChip}</span>
            <button onClick={onClearChip} aria-label={t("iw_cancel")} className="ms-auto"><X className="h-3.5 w-3.5" /></button>
          </div>
        )}
        {inputDisabled ? (
          disabledNode
        ) : (
          <Composer
            onSend={(txt, files) => { files.forEach(onAttach); if (txt) onSend(txt); }}
            placeholder={t("iw_composer_ph")}
            isBlocked={looksLikeKey}
            blockedHint={t("p1_key_blocked")}
          />
        )}
      </div>
    </div>
  );
}

function Message({ m, initials }: { m: ChatMsg; initials: string }) {
  if (m.role === "divider") {
    return (
      <div className="flex items-center gap-2 py-1 text-[11px] text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        <span className="shrink-0">— {m.text} —</span>
        <span className="h-px flex-1 bg-border" />
      </div>
    );
  }
  const isAgent = m.role === "agent";
  return (
    <div className={cn("flex gap-2.5", !isAgent && "flex-row-reverse")}>
      {isAgent
        ? <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-card"><SenaiyMark className="h-5 w-5" /></span>
        : <Avatar className="h-8 w-8 shrink-0"><AvatarFallback>{initials}</AvatarFallback></Avatar>}
      <div className={cn("min-w-0 max-w-[85%] space-y-2", !isAgent && "text-end")}>
        {m.text && <div className={cn("inline-block whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm", isAgent ? "bg-muted text-foreground" : "bg-primary text-primary-foreground")}>{m.text}{m.sub && <div className="mt-1 text-xs opacity-80">{m.sub}</div>}</div>}
        {m.renderRich?.()}
        {m.used
          ? <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-success" /> {m.usedText}</div>
          : <>
              {m.chips && m.chips.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {m.chips.map((c) => <button key={c.id} type="button" onClick={c.onClick} className="rounded-full border border-primary/40 bg-primary/5 px-3 py-1 text-xs text-primary hover:bg-primary/10">{c.label}</button>)}
                </div>
              )}
              {m.buttons && m.buttons.length > 0 && (
                <div className={cn("flex flex-wrap gap-2", !isAgent && "justify-end")}>
                  {m.buttons.map((b) => <Button key={b.id} size="sm" variant={b.variant ?? "default"} onClick={b.onClick}>{b.label}</Button>)}
                </div>
              )}
            </>}
      </div>
    </div>
  );
}
