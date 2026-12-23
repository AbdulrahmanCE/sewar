import { useState } from "react";
import { Collapsible, CollapsibleTrigger, CollapsibleContent, cn } from "@solvfast/ui";
import { ChevronDown, Check, Circle, Minus } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { loc as fmtLoc } from "@/lib/format";
import { appLogo } from "@/lib/logos";
import type { ImplState, Loc } from "@/data/types";
import { isGroup, type AppDef, type SidebarItem } from "@/lib/implementation/plan";
import { icon, sidebarStepStatus, type ModStatus } from "./util";

function StatusGlyph({ status }: { status: ModStatus | null }) {
  if (status === null) return null;
  if (status === "done") return <Check className="h-3.5 w-3.5 text-success" aria-label="Done" />;
  if (status === "current") return <span className="h-2 w-2 rounded-full bg-primary" aria-label="Current" />;
  if (status === "skipped") return <Minus className="h-3.5 w-3.5 text-muted-foreground" aria-label="Skipped" />;
  return <Circle className="h-3 w-3 text-muted-foreground/40" aria-label="Not started" />;
}

export default function AppSidebar({ app, impl, viewingKey, onOpen }: {
  app: AppDef; impl: ImplState; viewingKey: string; onOpen: (sidebarKey: string) => void;
}) {
  const { language } = useApp();
  const loc = (l: Loc) => fmtLoc(l, language);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ org: true });

  const Item = ({ it, nested }: { it: SidebarItem; nested?: boolean }) => {
    const Icon = icon(it.icon);
    const status = sidebarStepStatus(impl, app, it.key);
    const active = viewingKey === it.key;
    return (
      <button type="button" onClick={() => onOpen(it.key)}
        className={cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors", nested && "ps-7",
          active ? "bg-primary/10 font-medium text-primary" : "text-foreground/80 hover:bg-muted")}>
        <Icon className="h-[18px] w-[18px] shrink-0" />
        <span className="flex-1 truncate text-start">{loc(it.label)}</span>
        <StatusGlyph status={status} />
      </button>
    );
  };

  return (
    <aside className="flex w-60 shrink-0 flex-col border-e border-border bg-card/50">
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
        {appLogo(app.logo_key) && <img src={appLogo(app.logo_key)} alt="" className="h-8 w-8 rounded object-contain" />}
        <span className="min-w-0 flex-1 truncate font-bold text-primary">{loc(app.name)}</span>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </div>
      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
        {app.sidebar.map((node) => {
          if (isGroup(node)) {
            const Icon = icon(node.icon);
            const open = openGroups[node.group] ?? false;
            return (
              <Collapsible key={node.group} open={open} onOpenChange={(o) => setOpenGroups((p) => ({ ...p, [node.group]: o }))}>
                <CollapsibleTrigger className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-muted">
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="flex-1 truncate text-start">{loc(node.label)}</span>
                  <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-0.5 pt-0.5">
                  {node.items.map((it) => <Item key={it.key} it={it} nested />)}
                </CollapsibleContent>
              </Collapsible>
            );
          }
          return <Item key={node.key} it={node} />;
        })}
      </nav>
    </aside>
  );
}
