"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import {
  CheckCircle,
  XCircle,
  Edit,
  Trash2,
  Clock,
  Calendar,
  AlertCircle,
  Save,
  X,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useNotifications } from "@/components/layout/notifications";
import { LeaveTypeBadge } from "@/components/dashboard/shared/badges";
import { LeaveType } from "@/types/models";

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

export default function PendingRequests() {
  const toast = useToast();
  const confirm = useConfirm();
  const notifications = useNotifications();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<LeaveRequest>>({});

  const fetchRequests = async () => {
    try {
      const res = await fetch("/api/requests?status=PENDING");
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
  }, []);

  const handleAction = async (id: string, status: "APPROVED" | "REJECTED") => {
    try {
      const res = await fetch(`/api/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        setRequests((prev) => prev.filter((req) => req.id !== id));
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
    setEditingId(req.id);
    setEditForm({
      startDate: req.startDate.split('T')[0],
      endDate: req.endDate.split('T')[0],
      type: req.type,
      reason: req.reason,
      startTime: req.startTime,
      endTime: req.endTime,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = async (id: string) => {
    try {
      const res = await fetch(`/api/requests/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      if (res.ok) {
        await fetchRequests();
        setEditingId(null);
        setEditForm({});
        toast.success("Richiesta aggiornata");
      } else {
        toast.error("Impossibile aggiornare la richiesta");
      }
    } catch (error) {
      console.error("Error updating request", error);
      toast.error("Errore di connessione");
    }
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
        setRequests((prev) => prev.filter((req) => req.id !== id));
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Spinner size="lg" />
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="Nessuna richiesta in attesa"
        description="Le nuove richieste di ferie e permessi compariranno qui."
      />
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex items-center gap-2">
        <AlertCircle className="h-5 w-5 text-warning" />
        <h2 className="text-lg font-semibold text-foreground">
          Richieste in Attesa
        </h2>
        <span className="ml-auto rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          {requests.length}
        </span>
      </div>

      <div className="space-y-3">
        {requests.map((req) => (
          <div
            key={req.id}
            className="rounded-lg border border-border bg-muted/30 p-3 transition-colors hover:bg-muted/50"
          >
            {editingId === req.id ? (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">
                      Data Inizio
                    </Label>
                    <Input
                      type="date"
                      value={editForm.startDate || ""}
                      onChange={(e) =>
                        setEditForm({ ...editForm, startDate: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">
                      Data Fine
                    </Label>
                    <Input
                      type="date"
                      value={editForm.endDate || ""}
                      onChange={(e) =>
                        setEditForm({ ...editForm, endDate: e.target.value })
                      }
                      disabled={editForm.type === "PERMESSO"}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Tipo</Label>
                  <Select
                    value={editForm.type || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        type: e.target.value as LeaveType,
                        endDate: e.target.value === "PERMESSO" ? editForm.startDate : editForm.endDate
                      })
                    }
                  >
                    <option value="VACATION">Ferie</option>
                    <option value="PERMESSO">Permesso</option>
                    <option value="SICKNESS">Malattia</option>
                  </Select>
                </div>

                {editForm.type === "PERMESSO" && (
                  <div className="grid grid-cols-2 gap-4 animate-in slide-in-from-top-2">
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">
                        Ora Inizio
                      </Label>
                      <Input
                        type="time"
                        value={editForm.startTime || ""}
                        onChange={(e) =>
                          setEditForm({ ...editForm, startTime: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">
                        Ora Fine
                      </Label>
                      <Input
                        type="time"
                        value={editForm.endTime || ""}
                        onChange={(e) =>
                          setEditForm({ ...editForm, endTime: e.target.value })
                        }
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">
                    Motivazione
                  </Label>
                  <Textarea
                    className="resize-none"
                    rows={2}
                    value={editForm.reason || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, reason: e.target.value })
                    }
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button onClick={() => saveEdit(req.id)}>
                    <Save />
                    Salva
                  </Button>
                  <Button variant="outline" onClick={cancelEdit}>
                    <X />
                    Annulla
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-foreground">
                      {req.user.name || req.user.email}
                    </p>
                    <LeaveTypeBadge type={req.type} />
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                      {format(new Date(req.startDate), "d MMM", { locale: it })} -{" "}
                      {format(new Date(req.endDate), "d MMM yyyy", { locale: it })}
                    </span>
                    {req.type === "PERMESSO" && req.startTime && req.endTime && (
                      <>
                        <span className="text-muted-foreground/50">•</span>
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {req.startTime} - {req.endTime}
                        </span>
                      </>
                    )}
                  </div>

                  {req.reason && (
                    <p className="mt-1 text-xs italic text-muted-foreground">
                      &quot;{req.reason}&quot;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => startEdit(req)}
                    title="Modifica"
                    aria-label="Modifica richiesta"
                  >
                    <Edit />
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500/90 dark:hover:bg-emerald-500"
                    onClick={() => handleAction(req.id, "APPROVED")}
                  >
                    <CheckCircle />
                    Approva
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => handleAction(req.id, "REJECTED")}
                  >
                    <XCircle />
                    Rifiuta
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => deleteRequest(req.id)}
                    title="Elimina"
                    aria-label="Elimina richiesta"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
