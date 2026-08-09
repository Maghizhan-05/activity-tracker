"use client";

interface TooltipPayloadItem {
  color?: string;
  name?: string | number;
  value?: number | string;
  payload?: Record<string, unknown>;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  /** Formats the numeric value into a display string. */
  valueFormatter?: (value: number) => string;
  /** Reads the heading from this key on the datum instead of the axis label. */
  labelKey?: string;
}

/** Clean, theme-aware tooltip shared by all charts (Recharts injects props). */
export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter = (v) => String(v),
  labelKey,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const heading =
    labelKey && payload[0]?.payload
      ? payload[0].payload[labelKey]
      : label;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      {heading != null && (
        <p className="mb-1 font-medium text-popover-foreground">
          {String(heading)}
        </p>
      )}
      <div className="space-y-0.5">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center gap-2">
            <span
              className="inline-block size-2.5 rounded-[3px]"
              style={{ backgroundColor: entry.color ?? undefined }}
            />
            <span className="text-muted-foreground">
              {entry.name ?? "Value"}
            </span>
            <span className="ml-auto font-medium tabular-nums text-popover-foreground">
              {valueFormatter(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
