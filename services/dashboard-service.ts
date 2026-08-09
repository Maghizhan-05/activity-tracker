import type {
  ActivityWithClient,
  ChartDatum,
  DashboardData,
  DashboardStats,
  Insight,
} from "@/types";
import type { DateRange } from "@/lib/utils/date";
import { daysInRange, formatDisplayDate, weekdayName } from "@/lib/utils/date";
import { round2, formatHours, formatPercent } from "@/lib/utils/format";
import { format, parseISO } from "date-fns";

const DISTRIBUTION_BUCKETS: { label: string; min: number; max: number }[] = [
  { label: "0–2h", min: 0, max: 2 },
  { label: "2–4h", min: 2, max: 4 },
  { label: "4–6h", min: 4, max: 6 },
  { label: "6–8h", min: 6, max: 8 },
  { label: "8h+", min: 8, max: Infinity },
];

function computeStats(
  activities: ActivityWithClient[],
  hoursByClient: ChartDatum[],
): DashboardStats {
  const totalHours = round2(
    activities.reduce((sum, a) => sum + a.hours_worked, 0),
  );
  const totalActivities = activities.length;
  const activeClients = new Set(activities.map((a) => a.client_id)).size;
  const distinctDays = new Set(activities.map((a) => a.activity_date)).size;
  const avgHoursPerDay = distinctDays > 0 ? round2(totalHours / distinctDays) : 0;

  const top = hoursByClient[0];
  const mostWorkedClient = top ? { name: top.label, hours: top.value } : null;

  return {
    totalHours,
    totalActivities,
    activeClients,
    avgHoursPerDay,
    mostWorkedClient,
  };
}

function computeHoursByClient(activities: ActivityWithClient[]): ChartDatum[] {
  const map = new Map<string, number>();
  for (const a of activities) {
    map.set(a.client_name, (map.get(a.client_name) ?? 0) + a.hours_worked);
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value: round2(value) }))
    .sort((a, b) => b.value - a.value);
}

function computeTrend(
  activities: ActivityWithClient[],
  range: DateRange,
): ChartDatum[] {
  const byDate = new Map<string, number>();
  for (const a of activities) {
    byDate.set(
      a.activity_date,
      (byDate.get(a.activity_date) ?? 0) + a.hours_worked,
    );
  }
  const days = daysInRange(range);
  // Guard against pathologically large ranges in the chart.
  const capped = days.length > 120 ? days.slice(days.length - 120) : days;
  return capped.map((d) => ({
    label: format(parseISO(d), "dd MMM"),
    value: round2(byDate.get(d) ?? 0),
    date: d,
  }));
}

function computeDistribution(activities: ActivityWithClient[]): ChartDatum[] {
  return DISTRIBUTION_BUCKETS.map((b) => ({
    label: b.label,
    value: activities.filter(
      (a) => a.hours_worked >= b.min && a.hours_worked < b.max,
    ).length,
  }));
}

function computeInsights(
  activities: ActivityWithClient[],
  stats: DashboardStats,
  hoursByClient: ChartDatum[],
): Insight[] {
  if (activities.length === 0) return [];

  const insights: Insight[] = [];

  insights.push({
    id: "total",
    tone: "positive",
    text: `You logged ${formatHours(stats.totalHours)} hours across ${
      stats.totalActivities
    } ${stats.totalActivities === 1 ? "activity" : "activities"} this period.`,
  });

  const top = hoursByClient[0];
  if (top && stats.totalHours > 0) {
    insights.push({
      id: "top-client",
      tone: "info",
      text: `${top.label} accounted for ${formatPercent(
        top.value,
        stats.totalHours,
      )} of your logged hours.`,
    });
  }

  // Busiest weekday by summed hours.
  const byWeekday = new Map<string, number>();
  for (const a of activities) {
    const wd = weekdayName(a.activity_date);
    byWeekday.set(wd, (byWeekday.get(wd) ?? 0) + a.hours_worked);
  }
  const busiest = [...byWeekday.entries()].sort((a, b) => b[1] - a[1])[0];
  if (busiest) {
    insights.push({
      id: "busiest-day",
      tone: "neutral",
      text: `${busiest[0]} was your busiest day with ${formatHours(
        round2(busiest[1]),
      )} hours.`,
    });
  }

  if (stats.activeClients > 0) {
    insights.push({
      id: "clients",
      tone: "neutral",
      text: `You worked with ${stats.activeClients} ${
        stats.activeClients === 1 ? "client" : "clients"
      } during this period.`,
    });
  }

  if (stats.avgHoursPerDay > 0) {
    insights.push({
      id: "avg",
      tone: "info",
      text: `Your average logged time is ${formatHours(
        stats.avgHoursPerDay,
      )} hours per active day.`,
    });
  }

  return insights;
}

/**
 * Build every dashboard figure from a set of activities (pure — no DB access).
 * The same activity list feeds the table, KPIs, charts and insights so they
 * always agree.
 */
export function buildDashboardData(
  activities: ActivityWithClient[],
  range: DateRange,
): DashboardData {
  const hoursByClient = computeHoursByClient(activities);
  const stats = computeStats(activities, hoursByClient);
  return {
    stats,
    hoursByClient,
    hoursTrend: computeTrend(activities, range),
    hoursDistribution: computeDistribution(activities),
    insights: computeInsights(activities, stats, hoursByClient),
  };
}

/** Human label for a resolved range, e.g. "01 Aug 2026 – 09 Aug 2026". */
export function rangeLabel(range: DateRange): string {
  if (range.from === range.to) return formatDisplayDate(range.from);
  return `${formatDisplayDate(range.from)} – ${formatDisplayDate(range.to)}`;
}
