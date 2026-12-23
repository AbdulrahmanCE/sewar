import { useState } from "react";
import {
  Popover, PopoverTrigger, PopoverContent, Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, Button, Input,
} from "@solvfast/ui";
import {
  ChevronDown, Check, Minus, Plus, Search,
  Briefcase, Plane, Landmark, Bed, ShoppingBag, Truck, Stethoscope, GraduationCap, Building, CalendarHeart, Scale, HardHat, MoonStar,
  MessagesSquare, Inbox, Clock, Repeat, CalendarClock, UserPlus, FileText, FileSignature, Megaphone, BarChart3, ListChecks, ShieldCheck, Route, Lightbulb, Users, Wallet, Package, Receipt,
  type LucideIcon,
} from "lucide-react";

/** Kebab-name → Lucide component, for config-driven industry/challenge icons. */
const ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase, plane: Plane, landmark: Landmark, bed: Bed, "shopping-bag": ShoppingBag, truck: Truck,
  stethoscope: Stethoscope, "graduation-cap": GraduationCap, building: Building, "calendar-heart": CalendarHeart,
  scale: Scale, "hard-hat": HardHat, "moon-star": MoonStar,
  "messages-square": MessagesSquare, inbox: Inbox, clock: Clock, repeat: Repeat, "calendar-clock": CalendarClock,
  "user-plus": UserPlus, "file-text": FileText, "file-signature": FileSignature, megaphone: Megaphone,
  "bar-chart-3": BarChart3, "list-checks": ListChecks, "shield-check": ShieldCheck, route: Route, lightbulb: Lightbulb,
  users: Users, wallet: Wallet, package: Package, receipt: Receipt,
};
export function Icon({ name, className }: { name: string; className?: string }) {
  const C = ICONS[name] ?? Briefcase;
  return <C className={className} />;
}

/** A searchable single-select (Popover + Command). Used for country + city. */
export function SearchSelect({ value, onChange, options, placeholder, searchPlaceholder, renderOption, renderValue }: {
  value?: string; onChange: (v: string) => void;
  options: { value: string; label: string; keywords?: string }[];
  placeholder: string; searchPlaceholder?: string;
  renderOption?: (o: { value: string; label: string }) => React.ReactNode;
  renderValue?: (v: string) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex h-11 w-full items-center gap-2 rounded-lg border border-border bg-background/60 px-3 text-start text-sm">
          <span className="flex-1 truncate">{current ? (renderValue ? renderValue(current.value) : current.label) : <span className="text-muted-foreground">{placeholder}</span>}</span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder={searchPlaceholder ?? placeholder} />
          <CommandList>
            <CommandEmpty>—</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem key={o.value} value={`${o.label} ${o.keywords ?? ""}`} onSelect={() => { onChange(o.value); setOpen(false); }}>
                  <span className="flex-1">{renderOption ? renderOption(o) : o.label}</span>
                  {value === o.value && <Check className="h-4 w-4 text-primary" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** The big centred number field with − / +, range chips and a size line (users + customers questions). */
export function NumberField({ value, onChange, chips, footer }: {
  value: number; onChange: (n: number) => void;
  chips: { label: string; set: number; active: (n: number) => boolean }[];
  footer?: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-xs items-center gap-3">
        <Button variant="secondary" className="h-14 w-14 shrink-0 !rounded-xl" aria-label="decrease" onClick={() => onChange(Math.max(0, value - 1))}><Minus className="h-5 w-5" /></Button>
        <Input value={String(value)} onChange={(e) => onChange(Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0))} inputMode="numeric" className="h-14 flex-1 text-center !text-[28px] font-bold" />
        <Button variant="secondary" className="h-14 w-14 shrink-0 !rounded-xl" aria-label="increase" onClick={() => onChange(value + 1)}><Plus className="h-5 w-5" /></Button>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {chips.map((c) => (
          <button key={c.label} onClick={() => onChange(c.set)} className={`rounded-full border px-3 py-1 text-sm ${c.active(value) ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/50"}`}>{c.label}</button>
        ))}
      </div>
      {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}

export { Search };
