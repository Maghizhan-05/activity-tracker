"use client";

import * as React from "react";
import { BarChart3 } from "lucide-react";
import type { DashboardData } from "@/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HoursByClientChart } from "./hours-by-client-chart";
import { ClientShareChart } from "./client-share-chart";
import { HoursTrendChart } from "./hours-trend-chart";
import { HoursDistributionChart } from "./hours-distribution-chart";

type ChartType =
  | "hours_by_client"
  | "client_share"
  | "hours_trend"
  | "hours_distribution";

const CHART_META: Record<
  ChartType,
  { label: string; title: string; description: string }
> = {
  hours_by_client: {
    label: "Hours by Client",
    title: "Hours by Client",
    description: "Total hours worked for each client during the selected period.",
  },
  client_share: {
    label: "Client Distribution",
    title: "Client Distribution",
    description: "Share of your logged hours across clients.",
  },
  hours_trend: {
    label: "Daily Hours Trend",
    title: "Daily Hours Trend",
    description: "Hours logged across each day of the selected range.",
  },
  hours_distribution: {
    label: "Activity Duration",
    title: "Activity Duration Distribution",
    description: "How your individual activities are distributed by length.",
  },
};

const ORDER: ChartType[] = [
  "hours_by_client",
  "client_share",
  "hours_trend",
  "hours_distribution",
];

export function AnalyticsCard({ data }: { data: DashboardData }) {
  const [type, setType] = React.useState<ChartType>("hours_by_client");
  const meta = CHART_META[type];

  const hasActivity = data.stats.totalActivities > 0;

  function renderChart() {
    if (!hasActivity) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
          <BarChart3 className="size-8 opacity-40" />
          <p>No data for this period.</p>
          <p className="text-xs">
            Add activity entries to see analytics here.
          </p>
        </div>
      );
    }
    switch (type) {
      case "hours_by_client":
        return <HoursByClientChart data={data.hoursByClient} />;
      case "client_share":
        return <ClientShareChart data={data.hoursByClient} />;
      case "hours_trend":
        return <HoursTrendChart data={data.hoursTrend} />;
      case "hours_distribution":
        return <HoursDistributionChart data={data.hoursDistribution} />;
    }
  }

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="min-w-0">
          <CardTitle>{meta.title}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {meta.description}
          </p>
        </div>
        <Select value={type} onValueChange={(v) => setType(v as ChartType)}>
          <SelectTrigger className="w-[11rem] shrink-0" aria-label="Chart type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ORDER.map((t) => (
              <SelectItem key={t} value={t}>
                {CHART_META[t].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="h-[320px] w-full">{renderChart()}</div>
      </CardContent>
    </Card>
  );
}
