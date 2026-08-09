import {
  resolveDateRange,
  DEFAULT_TIMEZONE,
  type DatePreset,
  type DateRange,
} from "./date";
import type { FilterState } from "@/components/dashboard/filter-bar";

const VALID_PRESETS: DatePreset[] = [
  "today",
  "this_week",
  "this_month",
  "previous_month",
  "custom",
];

export type SearchParamsRecord = Record<
  string,
  string | string[] | undefined
>;

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export interface ResolvedFilters {
  state: FilterState;
  range: DateRange;
  clientId?: string;
}

/**
 * Turn raw page searchParams into a concrete date range + UI filter state.
 * Anchors "today" in the configured timezone so ranges are consistent.
 */
export function resolveFilters(
  sp: SearchParamsRecord,
  tz: string = DEFAULT_TIMEZONE,
): ResolvedFilters {
  const rawPreset = one(sp.range) as DatePreset | undefined;
  const preset: DatePreset =
    rawPreset && VALID_PRESETS.includes(rawPreset) ? rawPreset : "this_month";

  const from = one(sp.from);
  const to = one(sp.to);
  const clientId = one(sp.client) || "";

  const range = resolveDateRange(preset, tz, { from, to });

  return {
    state: { preset, from: range.from, to: range.to, clientId },
    range,
    clientId: clientId || undefined,
  };
}
