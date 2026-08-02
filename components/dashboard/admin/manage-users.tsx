"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import UserScheduleEditor from "@/components/dashboard/admin/user-schedule-editor";
import { UsersTable } from "./users/users-table";
import { UserCreateDialog } from "./users/user-create-dialog";
import { UserEditDialog } from "./users/user-edit-dialog";
import { UserDeleteDialog } from "./users/user-delete-dialog";
import { ResetPasswordDialog } from "./users/reset-password-dialog";
import type { UserWithFlags } from "./users/types";

type ManageUsersProps = {
  users: UserWithFlags[];
  currentUserId: string;
};

export default function ManageUsers({ users, currentUserId }: ManageUsersProps) {
  const router = useRouter();
  const toast = useToast();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithFlags | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserWithFlags | null>(null);
  const [resettingUser, setResettingUser] = useState<UserWithFlags | null>(null);
  const [scheduleUser, setScheduleUser] = useState<UserWithFlags | null>(null);

  const [remindingUserId, setRemindingUserId] = useState<string | null>(null);
  const [, startSendingReminder] = useTransition();

  const handleSendReminder = (user: UserWithFlags) => {
    setRemindingUserId(user.id);

    startSendingReminder(async () => {
      try {
        const response = await fetch(`/api/users/${user.id}/remind-timesheet`, {
          method: "POST",
        });

        const data = await response.json();

        if (response.status === 401) {
          router.push("/");
          return;
        }

        if (!response.ok) {
          toast.error(data.error || "Impossibile inviare il promemoria");
          return;
        }

        toast.success(data.message || `Promemoria inviato a ${user.email}`);
      } catch (err) {
        console.error(err);
        toast.error("Errore imprevisto durante l'invio del promemoria");
      } finally {
        setRemindingUserId(null);
      }
    });
  };

  return (
    <div>
      <PageHeader
        title="Gestione Utenti"
        description="Crea, modifica e gestisci gli account dei dipendenti."
        actions={
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus />
            Crea Utente
          </Button>
        }
      />

      <UsersTable
        users={users}
        currentUserId={currentUserId}
        remindingUserId={remindingUserId}
        onEdit={setEditingUser}
        onSchedule={setScheduleUser}
        onResetPassword={setResettingUser}
        onRemind={handleSendReminder}
        onDelete={setDeletingUser}
      />

      <UserCreateDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
      <UserEditDialog
        user={editingUser}
        currentUserId={currentUserId}
        onOpenChange={(open) => !open && setEditingUser(null)}
      />
      <UserDeleteDialog
        user={deletingUser}
        onOpenChange={(open) => !open && setDeletingUser(null)}
      />
      <ResetPasswordDialog
        user={resettingUser}
        onOpenChange={(open) => !open && setResettingUser(null)}
      />

      <UserScheduleEditor
        userId={scheduleUser?.id || ""}
        userName={scheduleUser?.name || scheduleUser?.email || ""}
        isOpen={!!scheduleUser}
        onClose={() => setScheduleUser(null)}
      />
    </div>
  );
}
