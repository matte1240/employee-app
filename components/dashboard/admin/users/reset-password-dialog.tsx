"use client";

import { useState, useTransition } from "react";
import { Info } from "lucide-react";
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
import { useToast } from "@/components/ui/toast";

interface ResetPasswordDialogProps {
  user: UserWithFlags | null;
  onOpenChange: (open: boolean) => void;
}

export function ResetPasswordDialog({
  user,
  onOpenChange,
}: ResetPasswordDialogProps) {
  const toast = useToast();
  const [manualPassword, setManualPassword] = useState(false);
  const [form, setForm] = useState({ newPassword: "", confirmPassword: "" });
  const [error, setError] = useState<string | null>(null);
  const [isResetting, startResetting] = useTransition();

  const close = () => {
    onOpenChange(false);
    setForm({ newPassword: "", confirmPassword: "" });
    setManualPassword(false);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (manualPassword) {
      if (form.newPassword !== form.confirmPassword) {
        setError("Le password non coincidono");
        return;
      }
      if (form.newPassword.length < 8) {
        setError("La password deve contenere almeno 8 caratteri");
        return;
      }
    }

    startResetting(async () => {
      try {
        const response = await fetch(`/api/users/${user.id}/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          ...(manualPassword && {
            body: JSON.stringify({ newPassword: form.newPassword }),
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setError(
            data.error ||
              (manualPassword
                ? "Impossibile reimpostare la password"
                : "Impossibile inviare l'email di reset")
          );
          return;
        }

        toast.success(
          manualPassword
            ? `Password reimpostata per ${user.email}`
            : `Email di reset inviata a ${user.email}`
        );
        close();
      } catch (err) {
        console.error(err);
        setError("Si è verificato un errore imprevisto");
      }
    });
  };

  return (
    <Dialog open={user !== null} onOpenChange={(o) => !o && close()}>
      <DialogClose onClose={close} />
      <DialogHeader>
        <DialogTitle>Reimposta Password</DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-medium">{user?.email}</p>
            <p className="mt-0.5 text-muted-foreground">
              {manualPassword
                ? "Imposta manualmente la nuova password. Nessuna email verrà inviata."
                : "Verrà inviata un'email con il link per reimpostare la password."}
            </p>
          </div>
        </div>

        <label className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-3">
          <Checkbox
            checked={manualPassword}
            onChange={(e) => setManualPassword(e.target.checked)}
            className="mt-0.5"
          />
          <span className="text-sm">
            <span className="font-medium">Imposta password manualmente</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Quando attivo, imposti la password direttamente senza inviare
              email all&apos;utente.
            </span>
          </span>
        </label>

        {manualPassword && (
          <>
            <div className="space-y-2">
              <Label htmlFor="reset-password">Nuova Password</Label>
              <Input
                id="reset-password"
                type="password"
                value={form.newPassword}
                onChange={(e) =>
                  setForm((f) => ({ ...f, newPassword: e.target.value }))
                }
                required
                minLength={8}
                placeholder="Almeno 8 caratteri"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reset-confirm">Conferma Nuova Password</Label>
              <Input
                id="reset-confirm"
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
          <Button type="submit" loading={isResetting}>
            {isResetting
              ? "Invio in corso..."
              : manualPassword
                ? "Reimposta Password"
                : "Invia Email"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
