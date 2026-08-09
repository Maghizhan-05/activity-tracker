/** Format an hours number: drop trailing .0, keep one decimal otherwise. */
export function formatHours(hours: number): string {
  if (!Number.isFinite(hours)) return "0";
  const rounded = Math.round(hours * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, "");
}

/** "7.5h" style short label. */
export function formatHoursLabel(hours: number): string {
  return `${formatHours(hours)}h`;
}

/** Round to 2 decimals as a number (avoids float noise in aggregates). */
export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Percentage 0-100 with one decimal, e.g. "52.3%". */
export function formatPercent(part: number, total: number): string {
  if (total <= 0) return "0%";
  const pct = (part / total) * 100;
  return `${Math.round(pct * 10) / 10}%`;
}

/** Initials from a full name, max 2 chars. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
