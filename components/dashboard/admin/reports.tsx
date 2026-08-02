"use client";

import { useState, useTransition, useEffect, useCallback } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import type { User } from "@/types/models";
import { cn } from "@/lib/utils";
import { downloadBlob } from "@/lib/utils/file-utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { MonthPicker } from "@/components/ui/month-picker";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BarChart } from "@/components/ui/charts/bar-chart";
import type { ChartSeries } from "@/components/ui/charts/chart-legend";
import { PageHeader } from "@/components/layout/page-header";
import { useToast } from "@/components/ui/toast";
import { useDataTable } from "@/hooks/use-data-table";

type SummaryRow = {
  userId: string;
  name: string;
  email: string;
  regular: number;
  overtime: number;
  permesso: number;
  permesso104: number;
  sickness: number;
  vacation: number;
  paternity: number;
  total: number;
};

type Summary = {
  month: string;
  users: SummaryRow[];
  totals: {
    regular: number;
    overtime: number;
    permesso: number;
    sickness: number;
    vacation: number;
    total: number;
  };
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

export default function AdminReports({ users }: { users: User[] }) {
  const toast = useToast();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}`;
  });
  const [summary, setSummary] = useState<Summary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [isExporting, startExporting] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = useCallback(async (month: string) => {
    setIsLoading(true);
    setError(null);
    try {
      // Aggregated server-side: no per-entry payload reaches the browser
      const res = await fetch(`/api/reports/summary?month=${month}`);
      if (!res.ok) throw new Error("Richiesta non riuscita");
      setSummary(await res.json());
    } catch (err) {
      console.error("Errore durante il caricamento del riepilogo:", err);
      setError("Errore nel caricamento dei dati per il mese selezionato");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary(selectedMonth);
  }, [selectedMonth, fetchSummary]);

  const rows = summary?.users ?? [];

  const table = useDataTable(rows, {
    searchKeys: ["name", "email"],
    initialSort: { key: "total", direction: "desc" },
    pageSize: 12,
  });

  const sortProps = (key: keyof SummaryRow) => ({
    sortable: true,
    sortDirection: table.sortKey === key ? table.sortDirection : null,
    onSort: () => table.toggleSort(key),
  });

  const handleExport = () => {
    startExporting(async () => {
      setError(null);
      try {
        const response = await fetch("/api/export-excel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userIds: Array.from(selectedUserIds),
            month: selectedMonth,
          }),
        });

        if (!response.ok) throw new Error("Esportazione fallita");

        const blob = await response.blob();
        downloadBlob(blob, `ore_${selectedMonth}.xlsx`);
        toast.success("Esportazione completata");
      } catch (err) {
        console.error("Errore durante l'esportazione:", err);
        setError("Errore durante l'esportazione. Riprova per favore.");
      }
    });
  };

  const toggleUser = (userId: string) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const allSelected =
    users.length > 0 && selectedUserIds.size === users.length;

  const chartRows = [...rows]
    .filter((r) => r.total > 0 || r.permesso > 0 || r.sickness > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 12)
    .map((r) => ({
      label: r.name,
      values: {
        regular: r.regular,
        overtime: r.overtime,
        permessoFerie: r.permesso + r.permesso104 + r.vacation,
        sickness: r.sickness,
      },
    }));

  return (
    <div>
      <PageHeader
        title="Report"
        description="Riepilogo mensile delle ore per dipendente ed esportazione Excel."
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
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile
              label="Ore ordinarie"
              value={summary?.totals.regular ?? 0}
              accent="var(--chart-1)"
            />
            <StatTile
              label="Straordinari"
              value={summary?.totals.overtime ?? 0}
              accent="var(--chart-2)"
            />
            <StatTile
              label="Permessi e ferie"
              value={
                (summary?.totals.permesso ?? 0) + (summary?.totals.vacation ?? 0)
              }
              accent="var(--chart-3)"
            />
            <StatTile
              label="Malattia"
              value={summary?.totals.sickness ?? 0}
              accent="var(--chart-4)"
            />
          </div>

          <Card>
            <h2 className="mb-1 text-lg font-semibold">Ore per dipendente</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Ripartizione del mese selezionato; il valore a destra è il totale
              delle ore registrate, assenze incluse.
            </p>
            {chartRows.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nessuna ora registrata in questo mese.
              </p>
            ) : (
              <BarChart
                rows={chartRows}
                series={SERIES}
                ariaLabel={`Ore lavorate per dipendente nel mese ${selectedMonth}`}
              />
            )}
          </Card>

          <Card noPadding>
            <div className="border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold">Dettaglio</h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead {...sortProps("name")} className="pl-6">
                    Dipendente
                  </TableHead>
                  <TableHead {...sortProps("regular")} className="text-right">
                    Ordinarie
                  </TableHead>
                  <TableHead {...sortProps("overtime")} className="text-right">
                    Straordinari
                  </TableHead>
                  <TableHead className="text-right">Perm/Ferie</TableHead>
                  <TableHead {...sortProps("sickness")} className="text-right">
                    Malattia
                  </TableHead>
                  <TableHead {...sortProps("total")} className="pr-6 text-right">
                    Totale lavorate
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.rows.map((row) => (
                  <TableRow key={row.userId}>
                    <TableCell className="pl-6 font-medium">
                      {row.name}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.regular.toFixed(1)}h
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.overtime.toFixed(1)}h
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {(row.permesso + row.permesso104 + row.vacation).toFixed(1)}h
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.sickness.toFixed(1)}h
                    </TableCell>
                    <TableCell className="pr-6 text-right font-semibold tabular-nums">
                      {row.total.toFixed(1)}h
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card>
            <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold">
              <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
              Esporta in Excel
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Seleziona i dipendenti da includere nel file del mese selezionato.
            </p>

            <div className="mb-4 flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setSelectedUserIds(
                    allSelected ? new Set() : new Set(users.map((u) => u.id))
                  )
                }
              >
                {allSelected ? "Deseleziona tutti" : "Seleziona tutti"}
              </Button>
              <span className="text-sm text-muted-foreground">
                {selectedUserIds.size} selezionat
                {selectedUserIds.size === 1 ? "o" : "i"}
              </span>
            </div>

            <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto scrollbar-thin sm:grid-cols-2">
              {users.map((user) => {
                const stats = rows.find((r) => r.userId === user.id);
                const checked = selectedUserIds.has(user.id);
                return (
                  <label
                    key={user.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/50",
                      checked && "border-foreground/30 bg-muted/50"
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onChange={() => toggleUser(user.id)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {user.name || user.email}
                      </span>
                      {user.name && (
                        <span className="block truncate text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      )}
                    </span>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {(stats?.total ?? 0).toFixed(1)}h
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="mt-4 flex justify-end">
              <Button
                onClick={handleExport}
                disabled={selectedUserIds.size === 0}
                loading={isExporting}
              >
                {!isExporting && <Download />}
                {isExporting ? "Esportazione..." : "Esporta in Excel"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
