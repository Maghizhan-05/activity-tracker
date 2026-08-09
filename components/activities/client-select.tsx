"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Client } from "@/types";

interface ClientSelectProps {
  clients: Client[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** Include an "All clients" option (for filters). */
  allowAll?: boolean;
}

export const ALL_CLIENTS = "__all__";

export function ClientSelect({
  clients,
  value,
  onChange,
  placeholder = "Select client",
  disabled,
  className,
  allowAll,
}: ClientSelectProps) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className={className} aria-label="Client">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value={ALL_CLIENTS}>All clients</SelectItem>}
        {clients.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.name}
            {!c.is_active ? " (inactive)" : ""}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
