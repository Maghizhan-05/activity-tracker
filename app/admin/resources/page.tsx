import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Users } from "lucide-react";
import { getCurrentProfile } from "@/services/profile-service";
import { getAssignedResources } from "@/services/resource-service";
import { getAssignableResources } from "@/services/team-service";
import { initials } from "@/lib/utils/format";
import { ManageTeamDialog } from "@/components/admin/manage-team-dialog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Resources · Activity Tracker" };

export default async function ResourcesPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "admin") redirect("/dashboard");

  const [resources, assignable] = await Promise.all([
    getAssignedResources(profile.id),
    getAssignableResources(profile.id),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Resources</h1>
          <p className="text-sm text-muted-foreground">
            The team members assigned to you.
          </p>
        </div>
        <ManageTeamDialog resources={assignable} />
      </div>

      {resources.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
            <Users className="size-8 text-muted-foreground/50" />
            <p className="font-medium">No resources assigned yet.</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Use “Manage team” above to add the resources you oversee.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((r) => (
            <Link key={r.id} href={`/admin/resources/${r.id}`} className="group">
              <Card className="transition-colors group-hover:border-primary/40">
                <CardHeader className="flex-row items-center gap-3 space-y-0">
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {initials(r.full_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="truncate text-base">
                      {r.full_name}
                    </CardTitle>
                    <p className="truncate text-xs text-muted-foreground">
                      {r.email}
                    </p>
                  </div>
                  {!r.is_active && <Badge variant="warning">Inactive</Badge>}
                </CardHeader>
                <CardContent>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                    View activity
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
