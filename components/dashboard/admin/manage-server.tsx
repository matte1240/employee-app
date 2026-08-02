"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { 
  Database, 
  Download, 
  Upload, 
  RefreshCw, 
  AlertTriangle, 
  FileText,
  HardDrive,
  ScrollText
} from "lucide-react";
import { downloadBlob } from "@/lib/utils/file-utils";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useConfirm } from "@/components/ui/confirm-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { LogViewer } from "@/components/dashboard/admin/log-viewer";

interface Backup {
  filename: string;
  size: number;
  sizeFormatted: string;
  created: string;
  modified: string;
}

export function ManageServer() {
  const router = useRouter();
  const confirm = useConfirm();
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchBackups = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch("/api/admin/backups");

      if (response.status === 401) {
        router.push("/");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Impossibile recuperare i backup");
      }

      setBackups(data.backups || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossibile caricare i backup");
      console.error("Error fetching backups:", err);
    }
  }, [router]);

  useEffect(() => {
    fetchBackups();
  }, [fetchBackups]);

  const handleCreateBackup = async () => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      const response = await fetch("/api/admin/backups", {
        method: "POST",
      });

      if (response.status === 401) {
        router.push("/");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Impossibile creare il backup");
      }

      setSuccess(`Backup creato con successo: ${data.filename}`);
      await fetchBackups();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossibile creare il backup");
      console.error("Error creating backup:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadBackup = async (filename: string) => {
    try {
      setError(null);
      setSuccess(null);

      const response = await fetch(
        `/api/admin/backups?filename=${encodeURIComponent(filename)}`
      );

      if (response.status === 401) {
        router.push("/");
        return;
      }

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Impossibile scaricare il backup");
      }

      // Download the blob
      const blob = await response.blob();
      downloadBlob(blob, filename);

      setSuccess(`Backup scaricato: ${filename}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossibile scaricare il backup");
      console.error("Error downloading backup:", err);
    }
  };

  const handleRestoreBackup = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".sql")) {
      setError("Solo file .sql sono permessi");
      return;
    }

    const confirmed = await confirm({
      title: "Ripristinare il database?",
      description: `Il ripristino sovrascriverà tutti i dati attuali con il backup "${file.name}". Questa operazione non può essere annullata.`,
      confirmLabel: "Ripristina",
      destructive: true,
    });

    if (!confirmed) {
      event.target.value = ""; // Reset file input
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/admin/backups/restore", {
        method: "POST",
        body: formData,
      });

      if (response.status === 401) {
        router.push("/");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Impossibile ripristinare il backup");
      }

      setSuccess(`Database ripristinato con successo da: ${file.name}`);
      await fetchBackups();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossibile ripristinare il backup");
      console.error("Error restoring backup:", err);
    } finally {
      setLoading(false);
      event.target.value = ""; // Reset file input
    }
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleString("it-IT", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div>
      <PageHeader
        title="Gestione Server"
        description="Backup del database e log di audit."
      />
      <div className="space-y-6">
        <Card>
          {/* Alerts */}
          {error && (
            <Alert variant="error" className="mb-6" title="Errore">{error}</Alert>
          )}

          {success && (
            <Alert variant="success" className="mb-6" title="Successo">{success}</Alert>
          )}

          {/* Actions */}
          <div className="mb-8 space-y-4">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
              <HardDrive className="h-5 w-5 text-muted-foreground" />
              Azioni Database
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Create Backup */}
              <div className="rounded-lg border border-border p-5">
                <h3 className="mb-2 flex items-center gap-2 font-medium text-foreground">
                  <Download className="h-4 w-4 text-muted-foreground" />
                  Crea Backup
                </h3>
                <p className="mb-4 text-sm text-muted-foreground">
                  Crea un dump completo del database PostgreSQL
                </p>
                <Button
                  onClick={handleCreateBackup}
                  loading={loading}
                  className="w-full"
                >
                  {!loading && <Download />}
                  {loading ? "Creazione in corso..." : "Crea Backup"}
                </Button>
              </div>

              {/* Restore Backup */}
              <div className="rounded-lg border border-border p-5">
                <h3 className="mb-2 flex items-center gap-2 font-medium text-foreground">
                  <Upload className="h-4 w-4 text-destructive" />
                  Ripristina Database
                </h3>
                <p className="mb-4 text-sm text-muted-foreground">
                  Carica un file .sql per ripristinare il database
                </p>
                <label className="block cursor-pointer">
                  <input
                    type="file"
                    accept=".sql"
                    onChange={handleRestoreBackup}
                    disabled={loading}
                    className="block w-full cursor-pointer text-sm text-muted-foreground file:mr-4 file:rounded-md file:border-0 file:bg-destructive/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-destructive hover:file:bg-destructive/20 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </label>
                <p className="mt-2 flex items-center gap-1 text-xs text-destructive">
                  <AlertTriangle className="h-3 w-3" />
                  Attenzione: questa operazione sovrascriverà tutti i dati!
                </p>
              </div>
            </div>
          </div>

          {/* Backups List */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
                <FileText className="h-5 w-5 text-muted-foreground" />
                Backup Disponibili ({backups.length})
              </h2>
              <Button variant="ghost" size="sm" onClick={fetchBackups}>
                <RefreshCw />
                Aggiorna Lista
              </Button>
            </div>

            {backups.length === 0 ? (
              <EmptyState
                icon={Database}
                title="Nessun backup disponibile"
                description="Crea il primo backup usando il pulsante sopra."
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome File</TableHead>
                      <TableHead>Dimensione</TableHead>
                      <TableHead>Data Creazione</TableHead>
                      <TableHead className="text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {backups.map((backup) => (
                      <TableRow key={backup.filename}>
                        <TableCell className="whitespace-nowrap text-sm font-medium">
                          <span className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            {backup.filename}
                          </span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {backup.sizeFormatted}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {formatDate(backup.created)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownloadBackup(backup.filename)}
                          >
                            <Download />
                            Scarica
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </Card>

        {/* Audit Logs */}
        <Card>
          <h2 className="mb-6 flex items-center gap-2 text-lg font-semibold text-foreground">
            <ScrollText className="h-5 w-5 text-muted-foreground" />
            Log di Audit
          </h2>
          <LogViewer />
        </Card>
      </div>
    </div>
  );
}