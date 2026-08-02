"use client";

import { ChartLegend, type ChartSeries } from "./chart-legend";

export interface TrendPoint {
  /** Column label, e.g. "mar" */
  label: string;
  values: Record<string, number>;
}

export interface TrendChartProps {
  points: TrendPoint[];
  series: ChartSeries[];
  ariaLabel: string;
  format?: (value: number) => string;
}

const HEIGHT = 200;
const PLOT_HEIGHT = 160;
const AXIS_WIDTH = 34;
const COLUMN_MAX_WIDTH = 24;
const SEGMENT_GAP = 2;

function niceCeil(value: number): number {
  if (value <= 0) return 10;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  return Math.ceil(value / magnitude) * magnitude;
}

/**
 * Stacked columns over time — pure SVG, no chart library.
 */
export function TrendChart({
  points,
  series,
  ariaLabel,
  format = (v) => `${v.toFixed(1)}h`,
}: TrendChartProps) {
  const totals = points.map((p) =>
    series.reduce((sum, s) => sum + (p.values[s.key] ?? 0), 0)
  );
  const max = niceCeil(Math.max(...totals, 1));

  const width = 560;
  const plotWidth = width - AXIS_WIDTH;
  const slot = plotWidth / Math.max(points.length, 1);
  const barWidth = Math.min(COLUMN_MAX_WIDTH, slot * 0.55);
  const ticks = [0, max / 2, max];

  return (
    <div className="space-y-3">
      <ChartLegend series={series} />
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        width="100%"
        height={HEIGHT}
        role="img"
        aria-label={ariaLabel}
        className="overflow-visible"
      >
        {ticks.map((tick) => {
          const y = PLOT_HEIGHT - (tick / max) * PLOT_HEIGHT;
          return (
            <g key={tick}>
              <line
                x1={AXIS_WIDTH}
                x2={width}
                y1={y}
                y2={y}
                stroke="var(--chart-grid)"
                strokeWidth={1}
              />
              <text
                x={AXIS_WIDTH - 8}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted-foreground text-[10px]"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {Math.round(tick)}
              </text>
            </g>
          );
        })}

        {points.map((point, i) => {
          const cx = AXIS_WIDTH + slot * i + slot / 2;
          const x = cx - barWidth / 2;
          let cursor = PLOT_HEIGHT;

          return (
            <g key={point.label}>
              {series.map((s) => {
                const value = point.values[s.key] ?? 0;
                if (value <= 0) return null;
                const raw = (value / max) * PLOT_HEIGHT;
                const segmentHeight = Math.max(raw - SEGMENT_GAP, 1);
                cursor -= raw;
                return (
                  <rect
                    key={s.key}
                    x={x}
                    y={cursor}
                    width={barWidth}
                    height={segmentHeight}
                    rx={2}
                    fill={s.color}
                  >
                    <title>{`${point.label} · ${s.label}: ${format(value)}`}</title>
                  </rect>
                );
              })}
              <text
                x={cx}
                y={PLOT_HEIGHT + 16}
                textAnchor="middle"
                className="fill-muted-foreground text-[10px]"
              >
                {point.label}
              </text>
              {totals[i] > 0 && (
                <text
                  x={cx}
                  y={PLOT_HEIGHT + 32}
                  textAnchor="middle"
                  className="fill-foreground text-[10px] font-medium"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {totals[i].toFixed(0)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
