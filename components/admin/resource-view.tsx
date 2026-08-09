import type { ActivityWithClient, Client, DashboardData, Profile } from "@/types";
import type { DateRange } from "@/lib/utils/date";
import { todayInTimezone, DEFAULT_TIMEZONE } from "@/lib/utils/date";
import { rangeLabel } from "@/services/dashboard-service";
import { Badge } from "@/components/ui/badge";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { InsightsCard } from "@/components/dashboard/insights-card";
import { AnalyticsCard } from "@/components/charts/analytics-card";
import { ActivityTable } from "@/components/activities/activity-table";

interface ResourceViewProps {
  resource: Profile;
  activities: ActivityWithClient[];
  clients: Client[];
  data: DashboardData;
  range: DateRange;
}

/**
 * Read-only analytics view of a single resource, shared by the admin dashboard
 * and the resource detail page.
 */
export function ResourceView({
  resource,
  activities,
  clients,
  data,
  range,
}: ResourceViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{resource.full_name}</h2>
          <p className="text-sm text-muted-foreground">
            {resource.email} · {rangeLabel(range)}
          </p>
        </div>
        {!resource.is_active && <Badge variant="warning">Deactivated</Badge>}
      </div>

      <KpiCards stats={data.stats} />

      <div className="grid gap-6 xl:grid-cols-2">
        <AnalyticsCard data={data} />
        <ActivityTable
          activities={activities}
          clients={clients}
          readOnly
          defaultDate={todayInTimezone(DEFAULT_TIMEZONE)}
          title={`${resource.full_name.split(" ")[0]}'s activities`}
          description="A read-only view of this resource's logged activity."
        />
      </div>

      <InsightsCard insights={data.insights} />
    </div>
  );
}
