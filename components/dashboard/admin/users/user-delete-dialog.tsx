"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import type { UserWithFlags } from "./types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

interface UserDeleteDialogProps {
  user: UserWithFlags | null;
  onOpenChange: (open: boolean) => void;
}

export function UserDeleteDialog({ user, onOpenChange }: UserDeleteDialogProps) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();

  const close = () => {
    onOpenChange(false);
    setError(null);
  };

  const handleDelete = () => {
    if (!user) return;
    setError(null);

    startDeleting(async () => {
      try {
        const response = await fetch(`/api/users/${user.id}`, {
          method: "DELETE",
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.error || "Impossibile eliminare l'utente");
          return;
        }

        toast.success(`Utente ${user.email} eliminato`);
        close();
        router.refresh();
      } catch (err) {
        console.error(err);
        setError("Si è verificato un errore imprevisto");
      }
    });
  };

  return (
    <Dialog open={user !== null} onOpenChange={(o) => !o && close()} size="sm">
      <DialogHeader>
        <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
          <Trash2 className="h-5 w-5 text-destructive" aria-hidden />
        </div>
        <DialogTitle>Eliminare l&apos;utente?</DialogTitle>
        <DialogDescription>
          Questo eliminerà permanentemente l&apos;utente{" "}
          <span className="font-medium text-foreground">{user?.email}</span> e
          tutte le sue registrazioni orarie. L&apos;azione non può essere
          annullata.
        </DialogDescription>
      </DialogHeader>

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button variant="outline" onClick={close}>
          Annulla
        </Button>
        <Button variant="destructive" onClick={handleDelete} loading={isDeleting}>
          {isDeleting ? "Eliminazione..." : "Elimina Utente"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
