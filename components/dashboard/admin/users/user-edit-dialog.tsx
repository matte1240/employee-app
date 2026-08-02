"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { UserRole } from "@/types/models";
import type { UserWithFlags } from "./types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useToast } from "@/components/ui/toast";

interface UserEditDialogProps {
  user: UserWithFlags | null;
  currentUserId: string;
  onOpenChange: (open: boolean) => void;
}

/**
 * Remounts the form per user (via key) so the fields initialise from props
 * instead of being synced by an effect.
 */
export function UserEditDialog({
  user,
  currentUserId,
  onOpenChange,
}: UserEditDialogProps) {
  if (!user) return null;
  return (
    <EditForm
      key={user.id}
      user={user}
      currentUserId={currentUserId}
      onOpenChange={onOpenChange}
    />
  );
}

function EditForm({
  user,
  currentUserId,
  onOpenChange,
}: {
  user: UserWithFlags;
  currentUserId: string;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState({
    name: user.name || "",
    email: user.email,
    role: user.role as UserRole,
    hasPermesso104: user.hasPermesso104 || false,
    hasPaternityLeave: user.hasPaternityLeave || false,
  });
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, startUpdating] = useTransition();

  const close = () => {
    onOpenChange(false);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startUpdating(async () => {
      try {
        const response = await fetch(`/api/users/${user.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.error || "Impossibile aggiornare l'utente");
          return;
        }

        toast.success("Utente aggiornato con successo");
        close();
        router.refresh();
      } catch (err) {
        console.error(err);
        setError("Si è verificato un errore imprevisto");
      }
    });
  };

  const isSelf = user.id === currentUserId;

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogClose onClose={close} />
      <DialogHeader>
        <DialogTitle>Modifica Utente</DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="edit-name">Nome Completo</Label>
          <Input
            id="edit-name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
            placeholder="Mario Rossi"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-email">Indirizzo Email</Label>
          <Input
            id="edit-email"
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            required
            placeholder="mario.rossi@esempio.com"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-role">Ruolo</Label>
          <Select
            id="edit-role"
            value={form.role}
            onChange={(e) =>
              setForm((f) => ({ ...f, role: e.target.value as UserRole }))
            }
            disabled={isSelf}
          >
            <option value="EMPLOYEE">Dipendente</option>
            <option value="ADMIN">Amministratore</option>
          </Select>
          {isSelf && (
            <p className="text-xs text-warning">
              Non puoi modificare il tuo ruolo per evitare di perdere
              l&apos;accesso amministratore.
            </p>
          )}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Permessi Speciali</legend>
          <label className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <Checkbox
              checked={form.hasPermesso104}
              onChange={(e) =>
                setForm((f) => ({ ...f, hasPermesso104: e.target.checked }))
              }
            />
            Abilita Permesso 104 (Max 24h/mese)
          </label>
          <label className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <Checkbox
              checked={form.hasPaternityLeave}
              onChange={(e) =>
                setForm((f) => ({ ...f, hasPaternityLeave: e.target.checked }))
              }
            />
            Abilita Maternità/Paternità Facoltativa (Max 10gg)
          </label>
        </fieldset>

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Annulla
          </Button>
          <Button type="submit" loading={isUpdating}>
            {isUpdating ? "Aggiornamento..." : "Aggiorna Utente"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
