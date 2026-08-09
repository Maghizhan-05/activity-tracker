"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartDatum } from "@/types";
import { formatHoursLabel } from "@/lib/utils/format";
import { PRIMARY_CHART_COLOR } from "./palette";
import { ChartTooltip } from "./chart-tooltip";

export function HoursTrendChart({ data }: { data: ChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={PRIMARY_CHART_COLOR}
              stopOpacity={0.3}
            />
            <stop
              offset="100%"
              stopColor={PRIMARY_CHART_COLOR}
              stopOpacity={0.02}
            />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={36}
          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          tickFormatter={(v) => `${v}h`}
        />
        <Tooltip
          content={
            <ChartTooltip valueFormatter={(v) => formatHoursLabel(v)} />
          }
        />
        <Area
          type="monotone"
          dataKey="value"
          name="Hours"
          stroke={PRIMARY_CHART_COLOR}
          strokeWidth={2}
          fill="url(#trendFill)"
          dot={false}
          activeDot={{ r: 4 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
