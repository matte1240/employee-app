"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import type { User } from "@/types/models";
import { Camera, Shield, User as UserIcon } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { RoleBadge } from "@/components/dashboard/shared/badges";

type EmployeeProfileProps = {
  user: User;
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function EmployeeProfile({ user }: EmployeeProfileProps) {
  const router = useRouter();
  const toast = useToast();

  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isUpdating, startUpdating] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError("Le password non corrispondono");
      return;
    }

    if (newPassword.length < 8) {
      setError("La password deve essere lunga almeno 8 caratteri");
      return;
    }

    startUpdating(async () => {
      try {
        const response = await fetch(`/api/users/${user.id}/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newPassword }),
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.error || "Errore nel cambio password");
          return;
        }

        setSuccess("Password cambiata con successo!");
        toast.success("Password aggiornata");
        setIsEditingPassword(false);
        setNewPassword("");
        setConfirmPassword("");
      } catch (err) {
        console.error(err);
        setError("Errore imprevisto");
      }
    });
  };

  const handleImageSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-picking the same file
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Il file deve essere un'immagine");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Immagine troppo grande (max 5MB)");
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(`/api/users/${user.id}/image`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setPreview(null);
        toast.error(data.error || "Caricamento non riuscito");
        return;
      }

      toast.success("Foto profilo aggiornata");
      // Refresh so the sidebar avatar (read server-side) updates too
      router.refresh();
    } catch (err) {
      console.error(err);
      setPreview(null);
      toast.error("Errore durante il caricamento");
    } finally {
      setIsUploading(false);
      URL.revokeObjectURL(localPreview);
    }
  };

  return (
    <div>
      <PageHeader
        title="Profilo"
        description="I tuoi dati account e le impostazioni di sicurezza."
      />

      <div className="space-y-6">
        <Card>
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
            <div className="relative">
              <Avatar
                src={preview ?? user.image}
                name={user.name ?? user.email}
                size="xl"
              />
              <Button
                type="button"
                size="icon"
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                loading={isUploading}
                aria-label="Cambia foto profilo"
                className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full border border-border shadow-sm"
              >
                {!isUploading && <Camera />}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelected}
                className="hidden"
              />
            </div>

            <div className="text-center sm:text-left">
              <h2 className="text-xl font-semibold">{user.name || "N/A"}</h2>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <div className="mt-2 flex justify-center sm:justify-start">
                <RoleBadge role={user.role} />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                JPG, PNG o WebP, fino a 5MB.
              </p>
            </div>
          </div>
        </Card>

        {success && <Alert variant="success">{success}</Alert>}
        {error && <Alert variant="error">{error}</Alert>}

        <Card>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <UserIcon className="h-5 w-5 text-muted-foreground" />
            Informazioni Profilo
          </h2>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Nome completo</dt>
              <dd className="mt-1 text-sm">{user.name || "N/A"}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Email</dt>
              <dd className="mt-1 text-sm">{user.email}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Ruolo</dt>
              <dd className="mt-1 text-sm">
                {user.role === "ADMIN" ? "Amministratore" : "Dipendente"}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">
                Data registrazione
              </dt>
              <dd className="mt-1 text-sm">
                {format(new Date(user.createdAt), "d MMMM yyyy", { locale: it })}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Shield className="h-5 w-5 text-muted-foreground" />
                Sicurezza
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Gestisci la tua password
              </p>
            </div>
            {!isEditingPassword && (
              <Button onClick={() => setIsEditingPassword(true)}>
                Cambia Password
              </Button>
            )}
          </div>

          {isEditingPassword ? (
            <form
              onSubmit={handlePasswordChange}
              className="space-y-4 border-t border-border pt-4"
            >
              <div className="space-y-2">
                <Label htmlFor="newPassword">Nuova Password</Label>
                <Input
                  type="password"
                  id="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Minimo 8 caratteri"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Conferma Password</Label>
                <Input
                  type="password"
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Ripeti la password"
                />
              </div>

              <div className="flex gap-3">
                <Button type="submit" loading={isUpdating}>
                  {isUpdating ? "Salvataggio..." : "Salva Password"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditingPassword(false);
                    setNewPassword("");
                    setConfirmPassword("");
                    setError(null);
                  }}
                >
                  Annulla
                </Button>
              </div>
            </form>
          ) : (
            <div className="border-t border-border pt-4">
              <p className="text-sm text-muted-foreground">
                Password configurata. Usa il pulsante sopra per cambiarla.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
