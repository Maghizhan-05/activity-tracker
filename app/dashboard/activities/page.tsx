import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/services/profile-service";
import { getActivities } from "@/services/activity-service";
import { getActiveClients } from "@/services/client-service";
import { resolveFilters, type SearchParamsRecord } from "@/lib/utils/filters";
import { todayInTimezone, DEFAULT_TIMEZONE } from "@/lib/utils/date";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { ActivityTable } from "@/components/activities/activity-table";

export const metadata: Metadata = { title: "Activities · Activity Tracker" };

export default async function ActivitiesPage({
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Activities</h1>
        <p className="text-sm text-muted-foreground">
          Record and review your activity entries.
        </p>
      </div>

      <FilterBar state={state} clients={clients} showClientFilter />

      <ActivityTable
        activities={activities}
        clients={clients}
        defaultDate={todayInTimezone(DEFAULT_TIMEZONE)}
        title="Your activities"
        description="Add a row to log a new entry, or edit existing ones inline."
      />
    </div>
  );
}
