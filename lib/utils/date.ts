import {
  parseISO,
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subMonths,
  eachDayOfInterval,
  isWeekend as dfnsIsWeekend,
} from "date-fns";
import { formatInTimeZone } from "date-fns-tz";

export const DEFAULT_TIMEZONE =
  process.env.REMINDER_TIMEZONE || "Asia/Kolkata";

/** A calendar date range, inclusive, as yyyy-MM-dd strings. */
export type DateRange = { from: string; to: string };

export type DatePreset =
  | "today"
  | "this_week"
  | "this_month"
  | "previous_month"
  | "custom";

/** Today's calendar date (yyyy-MM-dd) in the given IANA timezone. */
export function todayInTimezone(tz: string = DEFAULT_TIMEZONE): string {
  return formatInTimeZone(new Date(), tz, "yyyy-MM-dd");
}

/** ISO weekday (1 = Monday ... 7 = Sunday) in the given timezone. */
export function isoWeekdayInTimezone(tz: string = DEFAULT_TIMEZONE): number {
  return Number(formatInTimeZone(new Date(), tz, "i"));
}

/** True Mon-Fri in the given timezone. */
export function isWeekdayInTimezone(tz: string = DEFAULT_TIMEZONE): boolean {
  const d = isoWeekdayInTimezone(tz);
  return d >= 1 && d <= 5;
}

/**
 * Resolve a preset to a concrete inclusive date range.
 * Calendar arithmetic is done on the date-only string, so it is timezone-safe
 * once "today" has been anchored in the target timezone.
 */
export function resolveDateRange(
  preset: DatePreset,
  tz: string = DEFAULT_TIMEZONE,
  custom?: Partial<DateRange>,
): DateRange {
  const today = todayInTimezone(tz);
  const base = parseISO(today);
  const fmt = (d: Date) => format(d, "yyyy-MM-dd");

  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "this_week":
      return {
        from: fmt(startOfWeek(base, { weekStartsOn: 1 })),
        to: fmt(endOfWeek(base, { weekStartsOn: 1 })),
      };
    case "this_month":
      return { from: fmt(startOfMonth(base)), to: fmt(endOfMonth(base)) };
    case "previous_month": {
      const prev = subMonths(base, 1);
      return { from: fmt(startOfMonth(prev)), to: fmt(endOfMonth(prev)) };
    }
    case "custom":
      return {
        from: custom?.from || fmt(startOfMonth(base)),
        to: custom?.to || today,
      };
  }
}

/** All calendar days in a range, as yyyy-MM-dd (used to fill trend gaps). */
export function daysInRange(range: DateRange): string[] {
  const from = parseISO(range.from);
  const to = parseISO(range.to);
  if (to < from) return [];
  return eachDayOfInterval({ start: from, end: to }).map((d) =>
    format(d, "yyyy-MM-dd"),
  );
}

/** Human display of a date, e.g. "09 Aug 2026". */
export function formatDisplayDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), "dd MMM yyyy");
  } catch {
    return dateStr;
  }
}

/** Short weekday name, e.g. "Wed". */
export function weekdayName(dateStr: string): string {
  return format(parseISO(dateStr), "EEE");
}

/** Number of non-weekend days in a range (for avg-per-working-day). */
export function workingDaysInRange(range: DateRange): number {
  return daysInRange(range).filter((d) => !dfnsIsWeekend(parseISO(d))).length;
}

export const PRESET_LABELS: Record<DatePreset, string> = {
  today: "Today",
  this_week: "This Week",
  this_month: "This Month",
  previous_month: "Previous Month",
  custom: "Custom Range",
};
