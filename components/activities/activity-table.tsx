"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
  ArrowUpDown,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  createActivityAction,
  updateActivityAction,
  deleteActivityAction,
} from "@/lib/actions/activity";
import { activitySchema } from "@/lib/validations/activity";
import type { ActivityWithClient, Client } from "@/types";
import { formatDisplayDate } from "@/lib/utils/date";
import { formatHours } from "@/lib/utils/format";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { ClientSelect } from "./client-select";

type Draft = {
  activity_date: string;
  client_id: string;
  hours_worked: string;
  description: string;
};

type Mode =
  | { type: "idle" }
  | { type: "add" }
  | { type: "edit"; id: string };

type SortKey = "activity_date" | "hours_worked";

interface ActivityTableProps {
  activities: ActivityWithClient[];
  clients: Client[];
  /** Admin viewing a resource — no add/edit/delete. */
  readOnly?: boolean;
  defaultDate: string;
  title?: string;
  description?: string;
}

const emptyDraft = (date: string): Draft => ({
  activity_date: date,
  client_id: "",
  hours_worked: "",
  description: "",
});

export function ActivityTable({
  activities,
  clients,
  readOnly = false,
  defaultDate,
  title = "Activity Tracker",
  description = "Record what you worked on. Add a row and fill in the details.",
}: ActivityTableProps) {
  const router = useRouter();
  const [mode, setMode] = React.useState<Mode>({ type: "idle" });
  const [draft, setDraft] = React.useState<Draft>(emptyDraft(defaultDate));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, startTransition] = React.useTransition();
  const [deleteTarget, setDeleteTarget] =
    React.useState<ActivityWithClient | null>(null);

  // Client-side search + sort over the loaded rows.
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "activity_date",
    dir: "desc",
  });

  const activeClients = React.useMemo(
    () => clients.filter((c) => c.is_active),
    [clients],
  );

  const visible = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = term
      ? activities.filter(
          (a) =>
            a.description.toLowerCase().includes(term) ||
            a.client_name.toLowerCase().includes(term),
        )
      : activities;
    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sort.key === "hours_worked") {
        cmp = a.hours_worked - b.hours_worked;
      } else {
        cmp = a.activity_date.localeCompare(b.activity_date);
        if (cmp === 0) cmp = a.created_at.localeCompare(b.created_at);
      }
      return sort.dir === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [activities, search, sort]);

  function startAdd() {
    setErrors({});
    setDraft(emptyDraft(defaultDate));
    setMode({ type: "add" });
  }

  function startEdit(a: ActivityWithClient) {
    setErrors({});
    setDraft({
      activity_date: a.activity_date,
      client_id: a.client_id,
      hours_worked: String(a.hours_worked),
      description: a.description,
    });
    setMode({ type: "edit", id: a.id });
  }

  function cancel() {
    setMode({ type: "idle" });
    setErrors({});
  }

  function validate(): { ok: false } | { ok: true; data: ReturnType<typeof activitySchema.parse> } {
    const parsed = activitySchema.safeParse(draft);
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!map[key]) map[key] = issue.message;
      }
      setErrors(map);
      return { ok: false };
    }
    setErrors({});
    return { ok: true, data: parsed.data };
  }

  function save() {
    const result = validate();
    if (!result.ok) return;
    const data = result.data;

    startTransition(async () => {
      const res =
        mode.type === "edit"
          ? await updateActivityAction(mode.id, data)
          : await createActivityAction(data);

      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(mode.type === "edit" ? "Activity updated" : "Activity added");
      cancel();
      router.refresh();
    });
  }

  function doDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startTransition(async () => {
      const res = await deleteActivityAction(target.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Activity deleted");
      setDeleteTarget(null);
      router.refresh();
    });
  }

  function toggleSort(key: SortKey) {
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "desc" },
    );
  }

  const isEditingRow = (id: string) =>
    mode.type === "edit" && mode.id === id;

  const editorCells = (
    <>
      <TableCell className="align-top">
        <Input
          type="date"
          value={draft.activity_date}
          onChange={(e) =>
            setDraft((d) => ({ ...d, activity_date: e.target.value }))
          }
          aria-invalid={!!errors.activity_date}
          className="w-[9.5rem]"
        />
        {errors.activity_date && (
          <p className="mt-1 text-xs text-destructive">{errors.activity_date}</p>
        )}
      </TableCell>
      <TableCell className="align-top">
        <ClientSelect
          clients={activeClients}
          value={draft.client_id || undefined}
          onChange={(v) => setDraft((d) => ({ ...d, client_id: v }))}
          className="min-w-[10rem]"
        />
        {errors.client_id && (
          <p className="mt-1 text-xs text-destructive">{errors.client_id}</p>
        )}
      </TableCell>
      <TableCell className="align-top">
        <Input
          type="number"
          inputMode="decimal"
          step="0.25"
          min="0"
          placeholder="0.0"
          value={draft.hours_worked}
          onChange={(e) =>
            setDraft((d) => ({ ...d, hours_worked: e.target.value }))
          }
          aria-invalid={!!errors.hours_worked}
          className="w-[5.5rem]"
        />
        {errors.hours_worked && (
          <p className="mt-1 text-xs text-destructive">{errors.hours_worked}</p>
        )}
      </TableCell>
      <TableCell className="align-top">
        <Textarea
          rows={2}
          placeholder="What did you work on?"
          value={draft.description}
          onChange={(e) =>
            setDraft((d) => ({ ...d, description: e.target.value }))
          }
          aria-invalid={!!errors.description}
          className="min-w-[16rem]"
        />
        {errors.description && (
          <p className="mt-1 text-xs text-destructive">{errors.description}</p>
        )}
      </TableCell>
      <TableCell className="align-top">
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="default"
            onClick={save}
            disabled={pending}
            aria-label="Save activity"
          >
            {pending ? <Spinner /> : <Check className="size-4" />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={cancel}
            disabled={pending}
            aria-label="Cancel"
          >
            <X className="size-4" />
          </Button>
        </div>
      </TableCell>
    </>
  );

  return (
    <Card className="h-full">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {!readOnly && (
          <Button
            size="sm"
            onClick={startAdd}
            disabled={mode.type === "add" || pending}
          >
            <Plus className="size-4" /> Add Activity
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {activities.length > 0 && (
          <div className="relative max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description or client…"
              className="pl-8"
            />
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <button
                  type="button"
                  onClick={() => toggleSort("activity_date")}
                  className="inline-flex items-center gap-1 hover:text-foreground"
                >
                  Date <ArrowUpDown className="size-3" />
                </button>
              </TableHead>
              <TableHead>Client</TableHead>
              <TableHead>
                <button
                  type="button"
                  onClick={() => toggleSort("hours_worked")}
                  className="inline-flex items-center gap-1 hover:text-foreground"
                >
                  Hours <ArrowUpDown className="size-3" />
                </button>
              </TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="w-[6rem] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mode.type === "add" && (
              <TableRow className="bg-muted/40">{editorCells}</TableRow>
            )}

            {visible.length === 0 && mode.type !== "add" ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  {activities.length === 0
                    ? readOnly
                      ? "No activities recorded for this period."
                      : "No activities yet. Click “Add Activity” to record your first entry."
                    : "No activities match your search."}
                </TableCell>
              </TableRow>
            ) : (
              visible.map((a) =>
                isEditingRow(a.id) ? (
                  <TableRow key={a.id} className="bg-muted/40">
                    {editorCells}
                  </TableRow>
                ) : (
                  <TableRow key={a.id}>
                    <TableCell className="whitespace-nowrap font-medium">
                      {formatDisplayDate(a.activity_date)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {a.client_name}
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {formatHours(a.hours_worked)}
                    </TableCell>
                    <TableCell className="max-w-md">
                      <span className="line-clamp-2 text-muted-foreground">
                        {a.description}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        {!readOnly && (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => startEdit(a)}
                              disabled={pending || mode.type !== "idle"}
                              aria-label="Edit activity"
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setDeleteTarget(a)}
                              disabled={pending}
                              aria-label="Delete activity"
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ),
              )
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete activity?</DialogTitle>
            <DialogDescription>
              This will permanently remove the activity from{" "}
              {deleteTarget && formatDisplayDate(deleteTarget.activity_date)}. This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={doDelete}
              disabled={pending}
            >
              {pending && <Spinner />} Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
