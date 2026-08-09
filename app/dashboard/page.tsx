import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/services/profile-service";
import { getActivities } from "@/services/activity-service";
import { getActiveClients } from "@/services/client-service";
import { buildDashboardData, rangeLabel } from "@/services/dashboard-service";
import { resolveFilters, type SearchParamsRecord } from "@/lib/utils/filters";
import { todayInTimezone, DEFAULT_TIMEZONE } from "@/lib/utils/date";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { InsightsCard } from "@/components/dashboard/insights-card";
import { AnalyticsCard } from "@/components/charts/analytics-card";
import { ActivityTable } from "@/components/activities/activity-table";

export const metadata: Metadata = { title: "Dashboard · Activity Tracker" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const sp = await searchParams;
  const { state, range, clientId } = resolveFilters(sp);

  const [activities, clients] = await Promise.all([
    getActivities({
      userId: profile.id,
      from: range.from,
      to: range.to,
      clientId,
    }),
    getActiveClients(),
  ]);

  const data = buildDashboardData(activities, range);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome, {profile.full_name.split(" ")[0]}
        </h1>
        <p className="text-sm text-muted-foreground">{rangeLabel(range)}</p>
      </div>

      <FilterBar state={state} clients={clients} showClientFilter />

      <KpiCards stats={data.stats} />

      <div className="grid gap-6 xl:grid-cols-2">
        <ActivityTable
          activities={activities}
          clients={clients}
          defaultDate={todayInTimezone(DEFAULT_TIMEZONE)}
        />
        <AnalyticsCard data={data} />
      </div>

      <InsightsCard insights={data.insights} />
    </div>
  );
}
