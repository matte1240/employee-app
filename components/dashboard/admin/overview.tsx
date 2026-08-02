"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, UserCog, Users } from "lucide-react";
import type { User } from "@/types/models";
import { Avatar } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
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

type UserAggregate = User & {
  regularHours: number;
  overtimeHours: number;
  permessoHours: number;
  sicknessHours: number;
  vacationHours: number;
};

type AdminOverviewProps = {
  users: UserAggregate[];
};

export default function AdminOverview({ users }: AdminOverviewProps) {
  const router = useRouter();

  const table = useDataTable(users, {
    searchKeys: ["name", "email"],
    initialSort: { key: "name", direction: "asc" },
    pageSize: 10,
  });

  const sortProps = (key: keyof UserAggregate) => ({
    sortable: true,
    sortDirection: table.sortKey === key ? table.sortDirection : null,
    onSort: () => table.toggleSort(key),
  });

  const openCalendar = (userId: string) => {
    router.push(`/dashboard/calendar?userId=${userId}`);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground">
      <div className="flex flex-col gap-4 border-b border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-foreground">
          Utenti e Ore Lavorate
        </h2>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={table.search}
              onChange={(e) => table.setSearch(e.target.value)}
              placeholder="Cerca utente..."
              className="w-48 pl-9 sm:w-56"
              aria-label="Cerca utenti"
            />
          </div>
          <Link href="/dashboard/users" className={buttonVariants()}>
            <UserCog />
            Gestisci Utenti
          </Link>
        </div>
      </div>

      {table.filteredTotal === 0 ? (
        <EmptyState
          icon={Users}
          title="Nessun utente trovato"
          description={
            table.search
              ? `Nessun risultato per "${table.search}".`
              : "Gli utenti registrati compariranno qui."
          }
          className="m-4"
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead {...sortProps("name")} className="pl-6">
                  Utente
                </TableHead>
                <TableHead {...sortProps("email")} className="hidden md:table-cell">
                  Email
                </TableHead>
                <TableHead {...sortProps("role")} className="hidden md:table-cell">
                  Ruolo
                </TableHead>
                <TableHead {...sortProps("regularHours")} className="text-right">
                  Ore Totali
                </TableHead>
                <TableHead {...sortProps("overtimeHours")} className="text-right">
                  Straordinari
                </TableHead>
                <TableHead className="text-right">Perm/Ferie</TableHead>
                <TableHead {...sortProps("sicknessHours")} className="pr-6 text-right">
                  Malattia
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {table.rows.map((user) => {
                const totalUserHours = user.regularHours + user.overtimeHours;
                return (
                  <TableRow
                    key={user.id}
                    onClick={() => openCalendar(user.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openCalendar(user.id);
                      }
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`Apri il calendario di ${user.name ?? user.email}`}
                    className="cursor-pointer focus-visible:bg-muted/50 focus-visible:outline-none"
                  >
                    <TableCell className="whitespace-nowrap pl-6">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={user.image}
                          name={user.name ?? user.email}
                        />
                        <span className="text-sm font-medium">
                          {user.name || "N/A"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground md:table-cell">
                      {user.email}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap md:table-cell">
                      <RoleBadge role={user.role} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-sm font-semibold">
                      {totalUserHours.toFixed(1)}h
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-sm font-medium text-amber-600 dark:text-amber-400">
                      {user.overtimeHours.toFixed(1)}h
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-sm font-medium text-violet-600 dark:text-violet-400">
                      {(user.permessoHours + user.vacationHours).toFixed(1)}h
                    </TableCell>
                    <TableCell className="whitespace-nowrap pr-6 text-right text-sm font-medium text-red-600 dark:text-red-400">
                      {user.sicknessHours.toFixed(1)}h
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <div className="px-6 pb-2">
            <TablePagination
              page={table.page}
              pageCount={table.pageCount}
              total={table.filteredTotal}
              onPageChange={table.setPage}
            />
          </div>
        </>
      )}
    </div>
  );
}
