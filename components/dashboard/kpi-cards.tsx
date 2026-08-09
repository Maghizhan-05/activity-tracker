import {
  Clock,
  ListChecks,
  Building2,
  TrendingUp,
  Crown,
} from "lucide-react";
import type { DashboardStats } from "@/types";
import { formatHours } from "@/lib/utils/format";
import { Card } from "@/components/ui/card";

function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}

export function KpiCards({ stats }: { stats: DashboardStats }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      <KpiCard
        icon={Clock}
        label="Total Hours"
        value={formatHours(stats.totalHours)}
      />
      <KpiCard
        icon={ListChecks}
        label="Total Activities"
        value={String(stats.totalActivities)}
      />
      <KpiCard
        icon={Building2}
        label="Active Clients"
        value={String(stats.activeClients)}
      />
      <KpiCard
        icon={TrendingUp}
        label="Avg Hours / Day"
        value={formatHours(stats.avgHoursPerDay)}
        hint="Per active day"
      />
      <KpiCard
        icon={Crown}
        label="Most Worked Client"
        value={stats.mostWorkedClient?.name ?? "—"}
        hint={
          stats.mostWorkedClient
            ? `${formatHours(stats.mostWorkedClient.hours)} hours`
            : undefined
        }
      />
    </div>
  );
}
