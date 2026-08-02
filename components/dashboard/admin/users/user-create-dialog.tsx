"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import type { UserRole } from "@/types/models";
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

interface UserCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "EMPLOYEE" as UserRole,
  hasPermesso104: false,
  hasPaternityLeave: false,
};

export function UserCreateDialog({ open, onOpenChange }: UserCreateDialogProps) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [manualPassword, setManualPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, startCreating] = useTransition();

  const close = () => {
    onOpenChange(false);
    setForm(EMPTY_FORM);
    setManualPassword(false);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (manualPassword) {
      if (form.password !== form.confirmPassword) {
        setError("Le password non coincidono");
        return;
      }
      if (form.password.length < 8) {
        setError("La password deve contenere almeno 8 caratteri");
        return;
      }
    }

    startCreating(async () => {
      try {
        // /api/users/create generates a secure password and sends the
        // welcome email when no password is provided
        const body = {
          name: form.name,
          email: form.email,
          role: form.role,
          hasPermesso104: form.hasPermesso104,
          hasPaternityLeave: form.hasPaternityLeave,
          ...(manualPassword && { password: form.password }),
        };

        const response = await fetch("/api/users/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.error || "Impossibile creare l'utente");
          return;
        }

        toast.success(
          manualPassword
            ? `Utente ${form.email} creato con successo`
            : `Utente ${form.email} creato: riceverà un'email per impostare la password`
        );
        close();
        router.refresh();
      } catch (err) {
        console.error(err);
        setError("Si è verificato un errore imprevisto");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogClose onClose={close} />
      <DialogHeader>
        <DialogTitle>Crea Nuovo Utente</DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="create-name">Nome Completo</Label>
          <Input
            id="create-name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
            placeholder="Mario Rossi"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="create-email">Indirizzo Email</Label>
          <Input
            id="create-email"
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            required
            placeholder="mario.rossi@esempio.com"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="create-role">Ruolo</Label>
          <Select
            id="create-role"
            value={form.role}
            onChange={(e) =>
              setForm((f) => ({ ...f, role: e.target.value as UserRole }))
            }
          >
            <option value="EMPLOYEE">Dipendente</option>
            <option value="ADMIN">Amministratore</option>
          </Select>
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

        <label className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-3">
          <Checkbox
            checked={manualPassword}
            onChange={(e) => setManualPassword(e.target.checked)}
            className="mt-0.5"
          />
          <span className="text-sm">
            <span className="font-medium">Imposta password manualmente</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Se disattivato, l&apos;utente riceverà un&apos;email con il link per
              impostare la propria password.
            </span>
          </span>
        </label>

        {manualPassword && (
          <>
            <div className="space-y-2">
              <Label htmlFor="create-password">Password</Label>
              <Input
                id="create-password"
                type="password"
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
                required
                minLength={8}
                placeholder="Almeno 8 caratteri"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-confirm">Conferma Password</Label>
              <Input
                id="create-confirm"
                type="password"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm((f) => ({ ...f, confirmPassword: e.target.value }))
                }
                required
                minLength={8}
                placeholder="Ripeti la password"
              />
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <p className="text-muted-foreground">
                Nessuna email verrà inviata: comunica la password all&apos;utente
                di persona.
              </p>
            </div>
          </>
        )}

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Annulla
          </Button>
          <Button type="submit" loading={isCreating}>
            {isCreating ? "Creazione..." : "Crea Utente"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
