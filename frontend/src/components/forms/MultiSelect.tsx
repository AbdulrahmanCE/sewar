import { useState } from "react";
import {
  Button, Pill,
  Popover, PopoverTrigger, PopoverContent,
  Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem,
} from "@solvfast/ui";
import { Check, ChevronDown, X } from "lucide-react";

export interface MultiOption { value: string; label: string }

/**
 * A searchable multi-select built from the design system's Popover + Command + Pill.
 * Options are a fixed list — the user picks from them (no free-text creation). Selected
 * values render as removable chips below the trigger. Shared by Settings → Access (app
 * roles) and Settings → Languages. (Candidate for the @solvfast/ui package.)
 */
export function MultiSelect({
  options, value, onChange, placeholder, searchPlaceholder, emptyText, triggerLabel,
}: {
  options: MultiOption[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="secondary" role="combobox" aria-expanded={open} className="w-full max-w-sm justify-between font-normal">
            <span className="truncate text-muted-foreground">{triggerLabel || placeholder}</span>
            <ChevronDown className="h-4 w-4 opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
              <CommandGroup>
                {options.map((o) => (
                  <CommandItem key={o.value} value={o.label} onSelect={() => toggle(o.value)}>
                    <Check className={`h-4 w-4 ${value.includes(o.value) ? "opacity-100" : "opacity-0"}`} />
                    {o.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((v) => (
            <Pill key={v} className="gap-1 bg-primary/10 text-primary">
              {labelOf(v)}
              <button type="button" aria-label={`Remove ${labelOf(v)}`} onClick={() => toggle(v)} className="rounded-full hover:bg-primary/20">
                <X className="h-3 w-3" />
              </button>
            </Pill>
          ))}
        </div>
      )}
    </div>
  );
}
