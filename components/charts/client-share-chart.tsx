"use client";

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { ChartDatum } from "@/types";
import { formatHoursLabel } from "@/lib/utils/format";
import { colorAt } from "./palette";
import { ChartTooltip } from "./chart-tooltip";

export function ClientShareChart({ data }: { data: ChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Tooltip
          content={
            <ChartTooltip
              labelKey="label"
              valueFormatter={(v) => formatHoursLabel(v)}
            />
          }
        />
        <Legend
          verticalAlign="bottom"
          height={36}
          iconType="circle"
          wrapperStyle={{ fontSize: 12 }}
        />
        <Pie
          data={data}
          dataKey="value"
          nameKey="label"
          innerRadius="55%"
          outerRadius="80%"
          paddingAngle={2}
          stroke="var(--background)"
          strokeWidth={2}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={colorAt(i)} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}
