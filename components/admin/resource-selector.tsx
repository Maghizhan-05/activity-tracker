"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Profile } from "@/types";

interface ResourceSelectorProps {
  resources: Profile[];
  currentId: string;
  /** "param" updates ?resource= on the current page; "path" navigates to the detail route. */
  mode: "param" | "path";
  /** Extra query params to preserve across the change (e.g. range/client). */
  preserve?: Record<string, string>;
}

export function ResourceSelector({
  resources,
  currentId,
  mode,
  preserve = {},
}: ResourceSelectorProps) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  function onChange(id: string) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(preserve)) if (v) params.set(k, v);
    const qs = params.toString();

    const href =
      mode === "path"
        ? `/admin/resources/${id}${qs ? `?${qs}` : ""}`
        : `/admin?resource=${id}${qs ? `&${qs}` : ""}`;

    startTransition(() => router.push(href));
  }

  return (
    <div className="flex items-center gap-2" data-pending={pending}>
      <span className="flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Users className="size-4" />
      </span>
      <Select value={currentId} onValueChange={onChange}>
        <SelectTrigger
          className="w-[15rem] font-medium"
          aria-label="Select resource"
        >
          <SelectValue placeholder="Select a resource" />
        </SelectTrigger>
        <SelectContent>
          {resources.map((r) => (
            <SelectItem key={r.id} value={r.id}>
              {r.full_name}
              {!r.is_active ? " (inactive)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
