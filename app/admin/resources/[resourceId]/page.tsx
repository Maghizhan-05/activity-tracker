import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getCurrentProfile, getProfile } from "@/services/profile-service";
import {
  getAssignedResources,
  isResourceAssignedTo,
} from "@/services/resource-service";
import { getActivities } from "@/services/activity-service";
import { getActiveClients } from "@/services/client-service";
import { buildDashboardData } from "@/services/dashboard-service";
import { resolveFilters, type SearchParamsRecord } from "@/lib/utils/filters";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { ResourceSelector } from "@/components/admin/resource-selector";
import { ResourceView } from "@/components/admin/resource-view";

export const metadata: Metadata = { title: "Resource · Activity Tracker" };

export default async function ResourceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ resourceId: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "admin") redirect("/dashboard");

  const { resourceId } = await params;

  // Authorization gate: an admin can only open a resource assigned to them.
  const allowed = await isResourceAssignedTo(profile.id, resourceId);
  if (!allowed) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/resources">
            <ArrowLeft className="size-4" /> Back to resources
          </Link>
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
            <ShieldAlert className="size-8 text-destructive/70" />
            <p className="font-medium">You don&apos;t have access to this resource.</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              This resource is not assigned to you.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const sp = await searchParams;
  const { state, range, clientId } = resolveFilters(sp);

  const [resource, resources, activities, clients] = await Promise.all([
    getProfile(resourceId),
    getAssignedResources(profile.id),
    getActivities({
      userId: resourceId,
      from: range.from,
      to: range.to,
      clientId,
    }),
    getActiveClients(),
  ]);

  if (!resource) redirect("/admin/resources");

  const data = buildDashboardData(activities, range);

  const preserve: Record<string, string> = { range: state.preset };
  if (state.preset === "custom") {
    preserve.from = state.from;
    preserve.to = state.to;
  }
  if (clientId) preserve.client = clientId;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/resources">
            <ArrowLeft className="size-4" /> Resources
          </Link>
        </Button>
        <ResourceSelector
          resources={resources}
          currentId={resourceId}
          mode="path"
          preserve={preserve}
        />
      </div>

      <FilterBar state={state} clients={clients} showClientFilter />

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
