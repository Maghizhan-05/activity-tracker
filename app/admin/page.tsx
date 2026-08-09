import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/services/profile-service";
import { getAssignedResources } from "@/services/resource-service";
import { getActivities } from "@/services/activity-service";
import { getActiveClients } from "@/services/client-service";
import { buildDashboardData } from "@/services/dashboard-service";
import { resolveFilters, type SearchParamsRecord } from "@/lib/utils/filters";
import { Card, CardContent } from "@/components/ui/card";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { ResourceSelector } from "@/components/admin/resource-selector";
import { ResourceView } from "@/components/admin/resource-view";

export const metadata: Metadata = { title: "Admin · Activity Tracker" };

function AdminHeader() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Admin Dashboard</h1>
      <p className="text-sm text-muted-foreground">
        Review activity for the resources assigned to you.
      </p>
    </div>
  );
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "admin") redirect("/dashboard");

  const sp = await searchParams;
  const { state, range, clientId } = resolveFilters(sp);
  const resources = await getAssignedResources(profile.id);

  if (resources.length === 0) {
    return (
      <div className="space-y-6">
        <AdminHeader />
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
            <Users className="size-8 text-muted-foreground/50" />
            <p className="font-medium">No resources assigned yet.</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Assign the resources you oversee to see their activity here.
            </p>
            <Button asChild className="mt-2">
              <Link href="/admin/resources">Manage team</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Default to the first assigned resource; ignore a resource id that isn't
  // assigned to this manager (defence in depth alongside RLS).
  const requested = Array.isArray(sp.resource) ? sp.resource[0] : sp.resource;
  const assignedIds = new Set(resources.map((r) => r.id));
  const selectedId =
    requested && assignedIds.has(requested) ? requested : resources[0].id;
  const resource = resources.find((r) => r.id === selectedId)!;

  const preserve: Record<string, string> = { range: state.preset };
  if (state.preset === "custom") {
    preserve.from = state.from;
    preserve.to = state.to;
  }
  if (clientId) preserve.client = clientId;

  const [activities, clients] = await Promise.all([
    getActivities({
      userId: selectedId,
      from: range.from,
      to: range.to,
      clientId,
    }),
    getActiveClients(),
  ]);
  const data = buildDashboardData(activities, range);

  return (
    <div className="space-y-6">
      <AdminHeader />
      <ResourceSelector
        resources={resources}
        currentId={selectedId}
        mode="param"
        preserve={preserve}
      />
      <FilterBar
        state={state}
        clients={clients}
        showClientFilter
        preserve={{ resource: selectedId }}
      />
      <ResourceView
        resource={resource}
        activities={activities}
        clients={clients}
        data={data}
        range={range}
      />
    </div>
  );
}
