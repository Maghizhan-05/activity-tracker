"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import { toast } from "sonner";
import { toggleClientActiveAction } from "@/lib/actions/client";
import type { Client } from "@/types";
import { formatDisplayDate } from "@/lib/utils/date";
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ClientFormDialog } from "./client-form-dialog";

export function ClientsManager({
  clients,
  canManage,
  canCreate = canManage,
}: {
  clients: Client[];
  /** Admin: can edit / activate / deactivate clients. */
  canManage: boolean;
  /** Any signed-in user can add a client (defaults to canManage). */
  canCreate?: boolean;
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Client | null>(null);
  const [pending, startTransition] = React.useTransition();

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(c: Client) {
    setEditing(c);
    setDialogOpen(true);
  }

  function toggleActive(c: Client) {
    startTransition(async () => {
      const res = await toggleClientActiveAction(c.id, !c.is_active);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(c.is_active ? "Client deactivated" : "Client activated");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Clients</CardTitle>
          <CardDescription>
            {canManage
              ? "Add and manage the clients resources log activity against."
              : "Clients you can log activity against — add one if it's missing."}
          </CardDescription>
        </div>
        {canCreate && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-4" /> Add client
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              {canManage && (
                <TableHead className="text-right">Actions</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canManage ? 5 : 4}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No clients yet.
                  {canManage && " Click “Add client” to create one."}
                </TableCell>
              </TableRow>
            ) : (
              clients.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="max-w-sm text-muted-foreground">
                    <span className="line-clamp-1">{c.description || "—"}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.is_active ? "success" : "secondary"}>
                      {c.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDisplayDate(c.created_at.slice(0, 10))}
                  </TableCell>
                  {canManage && (
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleActive(c)}
                          disabled={pending}
                        >
                          {c.is_active ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Edit client"
                          onClick={() => openEdit(c)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>

      {canCreate && (
        <ClientFormDialog
          key={dialogOpen ? (editing?.id ?? "new") : "closed"}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          client={editing}
        />
      )}
    </Card>
  );
}
