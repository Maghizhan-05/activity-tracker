/**
 * Fixed chart palette (concrete colors so Recharts SVG fills render reliably
 * across browsers). Ordered for good adjacent contrast.
 */
export const CHART_COLORS = [
  "#4f46e5", // indigo
  "#0ea5a4", // teal
  "#f59e0b", // amber
  "#ef4444", // red
  "#a855f7", // violet
  "#22c55e", // green
  "#0284c7", // sky
  "#f97316", // orange
];

export function colorAt(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length];
}

export const PRIMARY_CHART_COLOR = CHART_COLORS[0];
