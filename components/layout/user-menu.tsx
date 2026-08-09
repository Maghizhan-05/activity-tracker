"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/lib/actions/auth";
import { initials } from "@/lib/utils/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Role } from "@/types";

export function UserMenu({
  fullName,
  email,
  role,
}: {
  fullName: string;
  email: string;
  role: Role;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
        {initials(fullName)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{fullName}</p>
        <div className="flex items-center gap-1.5">
          <Badge variant={role === "admin" ? "default" : "secondary"}>
            {role}
          </Badge>
          <span className="truncate text-xs text-muted-foreground">{email}</span>
        </div>
      </div>
      <form action={signOutAction}>
        <Button
          type="submit"
          size="icon"
          variant="ghost"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut className="size-4" />
        </Button>
      </form>
    </div>
  );
}
