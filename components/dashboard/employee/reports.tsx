"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Download } from "lucide-react";
import { downloadBlob } from "@/lib/utils/file-utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MonthPicker } from "@/components/ui/month-picker";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendChart } from "@/components/ui/charts/trend-chart";
import type { ChartSeries } from "@/components/ui/charts/chart-legend";
import { PageHeader } from "@/components/layout/page-header";
import { useToast } from "@/components/ui/toast";

type EmployeeReportsProps = {
  userId: string;
  userName: string;
  userEmail: string;
};

type SummaryRow = {
  regular: number;
  overtime: number;
  permesso: number;
  permesso104: number;
  sickness: number;
  vacation: number;
  total: number;
};

type SeriesPoint = {
  month: string;
  regular: number;
  overtime: number;
  permesso: number;
  sickness: number;
  vacation: number;
};

const SERIES: ChartSeries[] = [
  { key: "regular", label: "Ore ordinarie", color: "var(--chart-1)" },
  { key: "overtime", label: "Straordinari", color: "var(--chart-2)" },
  { key: "permessoFerie", label: "Permessi e ferie", color: "var(--chart-3)" },
  { key: "sickness", label: "Malattia", color: "var(--chart-4)" },
];

function StatTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {accent && (
          <span
            aria-hidden
            className="h-2 w-2 rounded-sm"
            style={{ background: accent }}
          />
        )}
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold">{value.toFixed(1)}h</p>
    </div>
  );
}

export default function UserReports({
  userId,
  userName,
}: EmployeeReportsProps) {
  const toast = useToast();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}`;
  });
  const [month, setMonth] = useState<SummaryRow | null>(null);
  const [series, setSeries] = useState<SeriesPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (monthValue: string) => {
    setIsLoading(true);
    setError(null);
    try {
      // Both aggregates are computed in the database
      const [summaryRes, trendRes] = await Promise.all([
        fetch(`/api/reports/summary?month=${monthValue}`),
        fetch(`/api/reports/summary?months=6`),
      ]);
      if (!summaryRes.ok || !trendRes.ok) throw new Error("Richiesta non riuscita");

      const summary = await summaryRes.json();
      const trend = await trendRes.json();
      setMonth(summary.users[0] ?? null);
      setSeries(trend.series ?? []);
    } catch (err) {
      console.error("Errore durante il caricamento del report:", err);
      setError("Errore nel caricamento dei dati");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load(selectedMonth);
  }, [selectedMonth, load]);

  const handleExport = async () => {
    setIsExporting(true);
    setError(null);
    try {
      const response = await fetch("/api/export-excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month: selectedMonth, userIds: [userId] }),
      });

      if (response.ok) {
        const blob = await response.blob();
        downloadBlob(
          blob,
          `ore_lavoro_${userName.replace(/\s+/g, "_")}_${selectedMonth}.xlsx`
        );
        toast.success("Report scaricato");
      } else {
        const data = await response.json();
        setError(data.error || "Errore nell'esportazione");
      }
    } catch (err) {
      console.error("Error exporting:", err);
      setError("Errore nell'esportazione");
    } finally {
      setIsExporting(false);
    }
  };

  const permessoFerie =
    (month?.permesso ?? 0) + (month?.permesso104 ?? 0) + (month?.vacation ?? 0);

  const points = series.map((p) => ({
    label: format(new Date(`${p.month}-15T12:00:00`), "MMM", { locale: it }),
    values: {
      regular: p.regular,
      overtime: p.overtime,
      permessoFerie: p.permesso + p.vacation,
      sickness: p.sickness,
    },
  }));

  return (
    <div>
      <PageHeader
        title="Report"
        description="Riepilogo delle tue ore e andamento degli ultimi 6 mesi."
        actions={
          <div className="w-48">
            <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
          </div>
        }
      />

      {error && (
        <Alert variant="error" className="mb-6">
          {error}
        </Alert>
      )}

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile
              label="Ore ordinarie"
              value={month?.regular ?? 0}
              accent="var(--chart-1)"
            />
            <StatTile
              label="Straordinari"
              value={month?.overtime ?? 0}
              accent="var(--chart-2)"
            />
            <StatTile
              label="Permessi e ferie"
              value={permessoFerie}
              accent="var(--chart-3)"
            />
            <StatTile
              label="Malattia"
              value={month?.sickness ?? 0}
              accent="var(--chart-4)"
            />
          </div>

          <Card>
            <h2 className="mb-1 text-lg font-semibold">Andamento 6 mesi</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Ore registrate per mese, con il totale sotto ogni colonna.
            </p>
            {points.every((p) =>
              Object.values(p.values).every((v) => v === 0)
            ) ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nessuna ora registrata negli ultimi 6 mesi.
              </p>
            ) : (
              <TrendChart
                points={points}
                series={SERIES}
                ariaLabel="Ore registrate negli ultimi sei mesi"
              />
            )}
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Esporta Report</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Scarica il dettaglio delle tue ore di{" "}
                  {format(new Date(`${selectedMonth}-15T12:00:00`), "MMMM yyyy", {
                    locale: it,
                  })}
                  .
                </p>
              </div>
              <Button onClick={handleExport} loading={isExporting}>
                {!isExporting && <Download />}
                {isExporting ? "Esportazione..." : "Scarica Excel"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
