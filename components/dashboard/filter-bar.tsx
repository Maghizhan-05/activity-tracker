"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import { PRESET_LABELS, type DatePreset } from "@/lib/utils/date";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ClientSelect, ALL_CLIENTS } from "@/components/activities/client-select";
import type { Client } from "@/types";

const PRESETS: DatePreset[] = [
  "today",
  "this_week",
  "this_month",
  "previous_month",
  "custom",
];

export interface FilterState {
  preset: DatePreset;
  from: string;
  to: string;
  clientId: string; // "" means all
}

interface FilterBarProps {
  state: FilterState;
  clients?: Client[];
  showClientFilter?: boolean;
  /** Extra params to preserve across navigation (e.g. admin resource id). */
  preserve?: Record<string, string>;
}

export function FilterBar({
  state,
  clients = [],
  showClientFilter = false,
  preserve = {},
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = React.useTransition();

  const push = React.useCallback(
    (next: Partial<FilterState>) => {
      const merged = { ...state, ...next };
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(preserve)) if (v) params.set(k, v);
      params.set("range", merged.preset);
      if (merged.preset === "custom") {
        if (merged.from) params.set("from", merged.from);
        if (merged.to) params.set("to", merged.to);
      }
      if (merged.clientId) params.set("client", merged.clientId);
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    },
    [state, preserve, pathname, router],
  );

  return (
    <div
      className={cn(
        "flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between",
        pending && "opacity-70",
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => push({ preset: p })}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              state.preset === p
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {PRESET_LABELS[p]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {state.preset === "custom" && (
          <>
            <div className="space-y-1">
              <Label htmlFor="from" className="text-xs text-muted-foreground">
                From
              </Label>
              <Input
                id="from"
                type="date"
                value={state.from}
                max={state.to || undefined}
                onChange={(e) => push({ from: e.target.value })}
                className="w-[9.5rem]"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="to" className="text-xs text-muted-foreground">
                To
              </Label>
              <Input
                id="to"
                type="date"
                value={state.to}
                min={state.from || undefined}
                onChange={(e) => push({ to: e.target.value })}
                className="w-[9.5rem]"
              />
            </div>
          </>
        )}

        {showClientFilter && clients.length > 0 && (
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Client</Label>
            <ClientSelect
              clients={clients}
              allowAll
              value={state.clientId || ALL_CLIENTS}
              onChange={(v) =>
                push({ clientId: v === ALL_CLIENTS ? "" : v })
              }
              className="w-[12rem]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
