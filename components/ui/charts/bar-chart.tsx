"use client";

import { ChartLegend, type ChartSeries } from "./chart-legend";

export interface BarChartRow {
  /** Row label, e.g. an employee name */
  label: string;
  /** Value per series key; missing keys count as 0 */
  values: Record<string, number>;
}

export interface BarChartProps {
  rows: BarChartRow[];
  series: ChartSeries[];
  /** Accessible description of what the chart shows */
  ariaLabel: string;
  /** Formats the value shown at the bar tip and in tooltips */
  format?: (value: number) => string;
}

const ROW_HEIGHT = 34;
const BAR_HEIGHT = 16;
const LABEL_WIDTH = 132;
const VALUE_WIDTH = 56;
const SEGMENT_GAP = 2;

/**
 * Horizontal stacked bars — part-to-whole per row, with long category names.
 * Pure SVG, no chart library.
 */
export function BarChart({
  rows,
  series,
  ariaLabel,
  format = (v) => `${v.toFixed(1)}h`,
}: BarChartProps) {
  const totals = rows.map((r) =>
    series.reduce((sum, s) => sum + (r.values[s.key] ?? 0), 0)
  );
  const max = Math.max(...totals, 1);

  const height = rows.length * ROW_HEIGHT;
  // viewBox width is fixed; the SVG scales to its container
  const width = 640;
  const plotWidth = width - LABEL_WIDTH - VALUE_WIDTH;

  return (
    <div className="space-y-3">
      <ChartLegend series={series} />
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label={ariaLabel}
        className="overflow-visible"
      >
        {rows.map((row, i) => {
          const y = i * ROW_HEIGHT;
          const total = totals[i];
          let x = LABEL_WIDTH;

          return (
            <g key={row.label}>
              <text
                x={LABEL_WIDTH - 10}
                y={y + ROW_HEIGHT / 2}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted-foreground text-[11px]"
              >
                {row.label.length > 20
                  ? `${row.label.slice(0, 19)}…`
                  : row.label}
              </text>

              {total === 0 ? (
                <rect
                  x={LABEL_WIDTH}
                  y={y + (ROW_HEIGHT - BAR_HEIGHT) / 2}
                  width={2}
                  height={BAR_HEIGHT}
                  className="fill-border"
                />
              ) : (
                series.map((s) => {
                  const value = row.values[s.key] ?? 0;
                  if (value <= 0) return null;
                  const raw = (value / max) * plotWidth;
                  const segmentWidth = Math.max(raw - SEGMENT_GAP, 1);
                  const segX = x;
                  x += raw;
                  return (
                    <rect
                      key={s.key}
                      x={segX}
                      y={y + (ROW_HEIGHT - BAR_HEIGHT) / 2}
                      width={segmentWidth}
                      height={BAR_HEIGHT}
                      rx={2}
                      fill={s.color}
                    >
                      <title>{`${row.label} · ${s.label}: ${format(value)}`}</title>
                    </rect>
                  );
                })
              )}

              <text
                x={LABEL_WIDTH + (total / max) * plotWidth + 8}
                y={y + ROW_HEIGHT / 2}
                dominantBaseline="middle"
                className="fill-foreground text-[11px] font-medium"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {format(total)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
