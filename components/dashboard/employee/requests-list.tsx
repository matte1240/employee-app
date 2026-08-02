"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import RequestLeaveModal from "./request-leave-modal";
import {
  Clock,
  Edit2,
  Trash2,
  Check,
  X,
  Filter,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useNotifications } from "@/components/layout/notifications";
import {
  LeaveTypeBadge,
  RequestStatusBadge,
} from "@/components/dashboard/shared/badges";

type LeaveRequest = {
  id: string;
  userId: string;
  startDate: string;
  endDate: string;
  type: "VACATION" | "SICKNESS" | "PERMESSO";
  status: "PENDING" | "APPROVED" | "REJECTED";
  reason?: string;
  startTime?: string;
  endTime?: string;
  user: {
    name: string | null;
    email: string;
  };
};

type RequestsListProps = {
  isAdmin: boolean;
};

export default function RequestsList({ isAdmin }: RequestsListProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const notifications = useNotifications();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [editingRequest, setEditingRequest] = useState<LeaveRequest | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchRequests = async () => {
    setIsLoading(true);
    try {
      let url = "/api/requests?";
      if (filterStatus !== "ALL") {
        url += `status=${filterStatus}&`;
      }
      // If not admin, the API automatically filters by current user

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setRequests(data);
      }
    } catch (error) {
      console.error("Failed to fetch requests", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus]);

  const handleAction = async (id: string, status: "APPROVED" | "REJECTED") => {
    const ok = await confirm({
      title:
        status === "APPROVED"
          ? "Approvare la richiesta?"
          : "Rifiutare la richiesta?",
      description: "Il dipendente riceverà una notifica via email.",
      confirmLabel: status === "APPROVED" ? "Approva" : "Rifiuta",
      destructive: status === "REJECTED",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        fetchRequests();
        toast.success(
          status === "APPROVED" ? "Richiesta approvata" : "Richiesta rifiutata"
        );
        notifications.refresh();
      } else {
        toast.error("Impossibile aggiornare la richiesta");
      }
    } catch (error) {
      console.error("Error updating request", error);
      toast.error("Errore di connessione");
    }
  };

  const startEdit = (req: LeaveRequest) => {
    setEditingRequest(req);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingRequest(null);
  };

  const deleteRequest = async (id: string) => {
    const ok = await confirm({
      title: "Eliminare la richiesta?",
      description: "L'operazione non può essere annullata.",
      confirmLabel: "Elimina",
      destructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/requests/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchRequests();
        toast.success("Richiesta eliminata");
        notifications.refresh();
      } else {
        toast.error("Impossibile eliminare la richiesta");
      }
    } catch (error) {
      console.error("Error deleting request", error);
      toast.error("Errore di connessione");
    }
  };

  const renderActions = (req: LeaveRequest) => (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:text-foreground"
        onClick={() => startEdit(req)}
        title="Modifica"
        aria-label="Modifica richiesta"
      >
        <Edit2 />
      </Button>
      {req.status === "PENDING" && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600"
            onClick={() => handleAction(req.id, "APPROVED")}
            title="Approva"
            aria-label="Approva richiesta"
          >
            <Check />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => handleAction(req.id, "REJECTED")}
            title="Rifiuta"
            aria-label="Rifiuta richiesta"
          >
            <X />
          </Button>
        </>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        onClick={() => deleteRequest(req.id)}
        title="Elimina"
        aria-label="Elimina richiesta"
      >
        <Trash2 />
      </Button>
    </div>
  );

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-col gap-4 border-b border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Gestione Richieste
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin
              ? "Gestisci le richieste di ferie e permessi dei dipendenti."
              : "Visualizza lo stato delle tue richieste di ferie e permessi."}
          </p>
        </div>
        <div className="relative">
          <Filter className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="min-w-44 [&>select]:pl-9"
          >
            <option value="ALL">Tutti gli stati</option>
            <option value="PENDING">In Attesa</option>
            <option value="APPROVED">Approvate</option>
            <option value="REJECTED">Rifiutate</option>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground">
          <Spinner size="lg" />
          <p className="text-sm">Caricamento richieste...</p>
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Nessuna richiesta trovata"
          description={
            filterStatus === "ALL"
              ? "Le richieste di ferie e permessi compariranno qui."
              : "Nessuna richiesta con questo stato."
          }
          className="m-4"
        />
      ) : (
        <div className="p-4">
          {/* Desktop Table View */}
          <div className="hidden rounded-lg border border-border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  {isAdmin && <TableHead>Utente</TableHead>}
                  <TableHead>Tipo</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead>Stato</TableHead>
                  <TableHead>Motivazione</TableHead>
                  {isAdmin && (
                    <TableHead className="text-right">Azioni</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((req) => (
                  <TableRow key={req.id}>
                    {isAdmin && (
                      <TableCell className="whitespace-nowrap text-sm font-medium">
                        {req.user.name || req.user.email}
                      </TableCell>
                    )}
                    <TableCell className="whitespace-nowrap">
                      <LeaveTypeBadge type={req.type} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      <div className="flex flex-col">
                        <span>
                          {format(new Date(req.startDate), "d MMM", { locale: it })} -{" "}
                          {format(new Date(req.endDate), "d MMM yyyy", { locale: it })}
                        </span>
                        {req.type === "PERMESSO" && req.startTime && req.endTime && (
                          <span className="mt-0.5 text-xs text-muted-foreground/70">
                            {req.startTime} - {req.endTime}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <RequestStatusBadge status={req.status} />
                    </TableCell>
                    <TableCell
                      className="max-w-xs truncate text-sm text-muted-foreground"
                      title={req.reason}
                    >
                      {req.reason || "-"}
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="whitespace-nowrap text-right">
                        {renderActions(req)}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card View */}
          <div className="space-y-4 md:hidden">
            {requests.map((req) => (
              <div
                key={req.id}
                className="space-y-3 rounded-lg border border-border bg-card p-4"
              >
                <div className="space-y-1">
                  {isAdmin && (
                    <p className="font-semibold text-foreground">
                      {req.user.name || req.user.email}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <LeaveTypeBadge type={req.type} />
                    <RequestStatusBadge status={req.status} />
                  </div>
                </div>

                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {format(new Date(req.startDate), "d MMM", { locale: it })} -{" "}
                      {format(new Date(req.endDate), "d MMM yyyy", { locale: it })}
                    </span>
                  </div>
                  {req.type === "PERMESSO" && req.startTime && req.endTime && (
                    <p className="pl-5 text-xs">
                      {req.startTime} - {req.endTime}
                    </p>
                  )}
                  {req.reason && (
                    <p className="mt-2 border-l-2 border-muted pl-2 text-xs italic">
                      &quot;{req.reason}&quot;
                    </p>
                  )}
                </div>

                {isAdmin && (
                  <div className="mt-2 border-t border-border pt-2">
                    {renderActions(req)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <RequestLeaveModal
        isOpen={isModalOpen}
        onClose={closeModal}
        editRequest={editingRequest}
      />
    </div>
  );
}
