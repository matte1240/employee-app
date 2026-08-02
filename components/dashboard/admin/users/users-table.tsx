"use client";

import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Bell, Calendar, Edit, Key, Search, Trash2, Users } from "lucide-react";
import type { UserWithFlags } from "./types";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { TablePagination } from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RoleBadge } from "@/components/dashboard/shared/badges";
import { useDataTable } from "@/hooks/use-data-table";

interface UsersTableProps {
  users: UserWithFlags[];
  currentUserId: string;
  remindingUserId: string | null;
  onEdit: (user: UserWithFlags) => void;
  onSchedule: (user: UserWithFlags) => void;
  onResetPassword: (user: UserWithFlags) => void;
  onRemind: (user: UserWithFlags) => void;
  onDelete: (user: UserWithFlags) => void;
}

export function UsersTable({
  users,
  currentUserId,
  remindingUserId,
  onEdit,
  onSchedule,
  onResetPassword,
  onRemind,
  onDelete,
}: UsersTableProps) {
  const table = useDataTable(users, {
    searchKeys: ["name", "email"],
    initialSort: { key: "name", direction: "asc" },
    pageSize: 10,
  });

  const sortProps = (key: keyof UserWithFlags) => ({
    sortable: true,
    sortDirection: table.sortKey === key ? table.sortDirection : null,
    onSort: () => table.toggleSort(key),
  });

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="Cerca per nome o email..."
          className="pl-9"
          aria-label="Cerca utenti"
        />
      </div>

      {table.filteredTotal === 0 ? (
        <EmptyState
          icon={Users}
          title="Nessun utente trovato"
          description={
            table.search
              ? `Nessun risultato per "${table.search}".`
              : "Crea il primo utente per iniziare."
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead {...sortProps("name")}>Nome</TableHead>
                <TableHead {...sortProps("email")}>Email</TableHead>
                <TableHead {...sortProps("role")}>Ruolo</TableHead>
                <TableHead {...sortProps("createdAt")}>Registrato</TableHead>
                <TableHead className="text-right">Azioni</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {table.rows.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <Avatar src={user.image} name={user.name ?? user.email} />
                      <span className="font-medium">
                        {user.name ?? "Non assegnato"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {user.email}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <RoleBadge role={user.role} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {format(user.createdAt, "d MMM yyyy", { locale: it })}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => onEdit(user)}
                        title="Modifica utente"
                        aria-label={`Modifica ${user.email}`}
                      >
                        <Edit />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => onSchedule(user)}
                        title="Orari settimanali"
                        aria-label={`Orari di ${user.email}`}
                      >
                        <Calendar />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => onResetPassword(user)}
                        title="Reimposta password"
                        aria-label={`Reimposta password di ${user.email}`}
                      >
                        <Key />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => onRemind(user)}
                        loading={remindingUserId === user.id}
                        title="Invia promemoria calendario"
                        aria-label={`Invia promemoria a ${user.email}`}
                      >
                        {remindingUserId !== user.id && <Bell />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => onDelete(user)}
                        disabled={user.id === currentUserId}
                        title={
                          user.id === currentUserId
                            ? "Non puoi eliminare il tuo account"
                            : "Elimina utente"
                        }
                        aria-label={`Elimina ${user.email}`}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="px-4 pb-2">
            <TablePagination
              page={table.page}
              pageCount={table.pageCount}
              total={table.filteredTotal}
              onPageChange={table.setPage}
            />
          </div>
        </div>
      )}
    </div>
  );
}
