"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, UserPlus, Check } from "lucide-react";
import { toast } from "sonner";
import {
  assignResourceAction,
  unassignResourceAction,
} from "@/lib/actions/team";
import type { AssignableResource } from "@/types";
import { initials } from "@/lib/utils/format";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";

export function ManageTeamDialog({
  resources,
}: {
  resources: AssignableResource[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [, startTransition] = React.useTransition();

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return resources;
    return resources.filter(
      (r) =>
        r.full_name.toLowerCase().includes(term) ||
        r.email.toLowerCase().includes(term),
    );
  }, [resources, search]);

  function toggle(resource: AssignableResource) {
    const currentlyAssigned = resource.assigned;
    setPendingId(resource.id);
    startTransition(async () => {
      const res = currentlyAssigned
        ? await unassignResourceAction(resource.id)
        : await assignResourceAction(resource.id);
      setPendingId(null);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        currentlyAssigned
          ? `Removed ${resource.full_name.split(" ")[0]} from your team`
          : `Added ${resource.full_name.split(" ")[0]} to your team`,
      );
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="size-4" /> Manage team
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Manage your team</DialogTitle>
          <DialogDescription>
            Add or remove the resources you oversee. Changes apply immediately.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resources…"
            className="pl-8"
          />
        </div>

        <div className="max-h-[22rem] space-y-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {resources.length === 0
                ? "No resources exist yet. Users are resources by default once they sign up."
                : "No resources match your search."}
            </p>
          ) : (
            filtered.map((r) => {
              const assigned = r.assigned;
              const isPending = pendingId === r.id;
              return (
                <div
                  key={r.id}
                  className="flex items-center gap-3 rounded-lg border p-2.5"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {initials(r.full_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {r.full_name}
                      {!r.is_active && (
                        <Badge variant="warning" className="ml-2">
                          Inactive
                        </Badge>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {r.email}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={assigned ? "outline" : "default"}
                    onClick={() => toggle(r)}
                    disabled={isPending}
                    className="w-[6.5rem] shrink-0"
                  >
                    {isPending ? (
                      <Spinner />
                    ) : assigned ? (
                      <>
                        <Check className="size-4" /> Assigned
                      </>
                    ) : (
                      "Add"
                    )}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
