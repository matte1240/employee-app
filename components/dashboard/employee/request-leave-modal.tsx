"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { RequestStatus } from "@/types/models";
import { TIME_OPTIONS } from "@/lib/utils/time-utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type RequestLeaveModalProps = {
  isOpen: boolean;
  onClose: () => void;
  editRequest?: {
    id: string;
    startDate: string;
    endDate: string;
    type: "VACATION" | "SICKNESS" | "PERMESSO";
    reason?: string;
    startTime?: string;
    endTime?: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
  } | null;
};

export default function RequestLeaveModal({ isOpen, onClose, editRequest }: RequestLeaveModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    startDate: "",
    endDate: "",
    type: "VACATION" as "VACATION" | "SICKNESS" | "PERMESSO",
    reason: "",
    startTime: "",
    endTime: "",
    status: "PENDING" as "PENDING" | "APPROVED" | "REJECTED",
  });

  // Update form when editRequest changes
  useEffect(() => {
    if (editRequest) {
      setFormData({
        startDate: editRequest.startDate.split('T')[0],
        endDate: editRequest.endDate.split('T')[0],
        type: editRequest.type,
        reason: editRequest.reason || "",
        startTime: editRequest.startTime || "",
        endTime: editRequest.endTime || "",
        status: editRequest.status,
      });
    } else {
      setFormData({
        startDate: "",
        endDate: "",
        type: "VACATION",
        reason: "",
        startTime: "",
        endTime: "",
        status: "PENDING",
      });
    }
    setError(null);
    setSuccess(null);
  }, [editRequest, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    startTransition(async () => {
      try {
        const url = editRequest ? `/api/requests/${editRequest.id}` : "/api/requests";
        const method = editRequest ? "PUT" : "POST";

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });

        if (!res.ok) {
          const msg = await res.text();
          throw new Error(msg);
        }

        setSuccess(editRequest ? "Richiesta aggiornata con successo!" : "Richiesta inviata con successo!");
        setTimeout(() => {
          onClose();
          router.refresh();
        }, 1500);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Si è verificato un errore");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogClose onClose={onClose} />
      <DialogHeader>
        <DialogTitle>
          {editRequest ? "Modifica Richiesta" : "Richiedi Ferie/Permesso"}
        </DialogTitle>
      </DialogHeader>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive animate-in slide-in-from-top-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/50 bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400 animate-in slide-in-from-top-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="leave-start">Data Inizio</Label>
            <Input
              id="leave-start"
              type="date"
              required
              value={formData.startDate}
              onChange={(e) => {
                const newStartDate = e.target.value;
                setFormData((prev) => ({
                  ...prev,
                  startDate: newStartDate,
                  // If type is PERMESSO, force endDate to match startDate
                  endDate: prev.type === "PERMESSO" ? newStartDate : prev.endDate,
                }));
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="leave-end">Data Fine</Label>
            <Input
              id="leave-end"
              type="date"
              required
              disabled={formData.type === "PERMESSO"}
              value={formData.endDate}
              onChange={(e) =>
                setFormData({ ...formData, endDate: e.target.value })
              }
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="leave-type">Tipo Richiesta</Label>
          <Select
            id="leave-type"
            value={formData.type}
            onChange={(e) => {
              const newType = e.target.value as "VACATION" | "PERMESSO";
              setFormData((prev) => ({
                ...prev,
                type: newType,
                // If switching to PERMESSO, sync endDate with startDate
                endDate: newType === "PERMESSO" ? prev.startDate : prev.endDate,
              }));
            }}
          >
            <option value="VACATION">Ferie</option>
            <option value="PERMESSO">Permesso</option>
          </Select>
        </div>

        {formData.type === "PERMESSO" && (
          <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
            <div className="space-y-2">
              <Label htmlFor="leave-start-time">Ora Inizio</Label>
              <Select
                id="leave-start-time"
                required
                value={formData.startTime}
                onChange={(e) =>
                  setFormData({ ...formData, startTime: e.target.value })
                }
              >
                <option value="">Seleziona orario</option>
                {TIME_OPTIONS.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="leave-end-time">Ora Fine</Label>
              <Select
                id="leave-end-time"
                required
                value={formData.endTime}
                onChange={(e) =>
                  setFormData({ ...formData, endTime: e.target.value })
                }
              >
                <option value="">Seleziona orario</option>
                {TIME_OPTIONS.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        )}

        {editRequest && (
          <div className="space-y-2">
            <Label htmlFor="leave-status">Stato</Label>
            <Select
              id="leave-status"
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value as RequestStatus })
              }
            >
              <option value="PENDING">In Attesa</option>
              <option value="APPROVED">Approvata</option>
              <option value="REJECTED">Rifiutata</option>
            </Select>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="leave-reason">Motivazione (opzionale)</Label>
          <Textarea
            id="leave-reason"
            className="resize-none"
            rows={3}
            value={formData.reason}
            onChange={(e) =>
              setFormData({ ...formData, reason: e.target.value })
            }
            placeholder="Inserisci note aggiuntive..."
          />
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
          >
            Annulla
          </Button>
          <Button type="submit" loading={isPending}>
            {isPending
              ? "Salvataggio..."
              : editRequest
                ? "Salva Modifiche"
                : "Invia Richiesta"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
