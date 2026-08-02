export interface ChartSeries {
  key: string;
  label: string;
  /** CSS color (a --chart-N token) */
  color: string;
}

/**
 * Identity is never carried by color alone: every chart with two or more
 * series ships this legend.
 */
export function ChartLegend({ series }: { series: ChartSeries[] }) {
  if (series.length < 2) return null;

  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {series.map((s) => (
        <li
          key={s.key}
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <span
            aria-hidden
            className="h-2.5 w-2.5 shrink-0 rounded-sm"
            style={{ background: s.color }}
          />
          {s.label}
        </li>
      ))}
    </ul>
  );
}
