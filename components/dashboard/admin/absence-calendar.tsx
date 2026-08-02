"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  isSameDay,
  startOfMonth,
} from "date-fns";
import { it } from "date-fns/locale";
import { CalendarOff, ChevronLeft, ChevronRight, Palmtree } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getHolidayName, isHoliday } from "@/lib/utils/holiday-utils";
import { cn } from "@/lib/utils";

export interface AbsenceDTO {
  id: string;
  userId: string;
  userName: string;
  userImage?: string | null;
  /** YYYY-MM-DD */
  startDate: string;
  endDate: string;
  type: "VACATION" | "SICKNESS" | "PERMESSO";
  status: "PENDING" | "APPROVED";
  startTime?: string | null;
  endTime?: string | null;
}

interface AbsenceCalendarProps {
  initialAbsences: AbsenceDTO[];
  /** YYYY-MM of the server-rendered month */
  initialMonth: string;
}

const TYPE_META = {
  VACATION: { label: "Ferie", color: "var(--absence-vacation)" },
  PERMESSO: { label: "Permesso", color: "var(--absence-permesso)" },
  SICKNESS: { label: "Malattia", color: "var(--absence-sickness)" },
} as const;

/** Day index within the month (1-based), clamped to the month's bounds */
function dayIndex(date: Date, monthStart: Date, monthEnd: Date): number {
  if (date < monthStart) return 1;
  if (date > monthEnd) return monthEnd.getDate();
  return date.getDate();
}

function formatRange(absence: AbsenceDTO): string {
  const start = new Date(`${absence.startDate}T12:00:00`);
  const end = new Date(`${absence.endDate}T12:00:00`);
  const sameDay = isSameDay(start, end);
  const range = sameDay
    ? format(start, "d MMMM", { locale: it })
    : `${format(start, "d MMM", { locale: it })} – ${format(end, "d MMM", { locale: it })}`;
  const time =
    absence.startTime && absence.endTime
      ? `, ${absence.startTime}–${absence.endTime}`
      : "";
  return `${range}${time}`;
}

export default function AbsenceCalendar({
  initialAbsences,
  initialMonth,
}: AbsenceCalendarProps) {
  const [month, setMonth] = useState(
    () => new Date(`${initialMonth}-01T12:00:00`)
  );
  const [absences, setAbsences] = useState(initialAbsences);
  const [isLoading, setIsLoading] = useState(false);
  // The server-rendered month is only good until the user navigates away:
  // coming back to it must refetch rather than reuse the other month's state.
  const seedConsumed = useRef(false);

  const monthStart = useMemo(() => startOfMonth(month), [month]);
  const monthEnd = useMemo(() => endOfMonth(month), [month]);
  const days = useMemo(
    () => eachDayOfInterval({ start: monthStart, end: monthEnd }),
    [monthStart, monthEnd]
  );

  const fetchMonth = useCallback(async (target: Date) => {
    setIsLoading(true);
    try {
      const from = format(startOfMonth(target), "yyyy-MM-dd");
      const to = format(endOfMonth(target), "yyyy-MM-dd");
      const res = await fetch(
        `/api/requests?status=SCHEDULED&from=${from}&to=${to}`
      );
      if (!res.ok) return;
      const data = await res.json();
      setAbsences(
        data.map(
          (r: {
            id: string;
            userId: string;
            startDate: string;
            endDate: string;
            type: AbsenceDTO["type"];
            status: AbsenceDTO["status"];
            startTime?: string | null;
            endTime?: string | null;
            user: { name: string | null; email: string };
          }) => ({
            id: r.id,
            userId: r.userId,
            userName: r.user.name ?? r.user.email,
            startDate: r.startDate.slice(0, 10),
            endDate: r.endDate.slice(0, 10),
            type: r.type,
            status: r.status,
            startTime: r.startTime,
            endTime: r.endTime,
          })
        )
      );
    } catch (err) {
      console.error("Impossibile caricare le assenze", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (format(month, "yyyy-MM") === initialMonth && !seedConsumed.current) {
      return;
    }
    seedConsumed.current = true;
    fetchMonth(month);
  }, [month, initialMonth, fetchMonth]);

  // One row per person, so overlapping absences stay readable
  const rows = useMemo(() => {
    const byUser = new Map<
      string,
      { userId: string; userName: string; userImage?: string | null; items: AbsenceDTO[] }
    >();
    for (const absence of absences) {
      const row = byUser.get(absence.userId) ?? {
        userId: absence.userId,
        userName: absence.userName,
        userImage: absence.userImage,
        items: [],
      };
      row.items.push(absence);
      byUser.set(absence.userId, row);
    }
    return [...byUser.values()].sort((a, b) =>
      a.userName.localeCompare(b.userName, "it")
    );
  }, [absences]);

  const today = new Date();
  const gridTemplate = `minmax(0, 1fr)`;

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex flex-col gap-4 border-b border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Palmtree className="h-5 w-5 text-muted-foreground" aria-hidden />
            Assenze programmate
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ferie, permessi e malattie approvate o in attesa.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-border p-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            onClick={() => setMonth((m) => addMonths(m, -1))}
            aria-label="Mese precedente"
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-32 text-center text-sm font-medium capitalize">
            {format(month, "MMMM yyyy", { locale: it })}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            onClick={() => setMonth((m) => addMonths(m, 1))}
            aria-label="Mese successivo"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="px-6 py-4">
        <ul className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {(
            Object.entries(TYPE_META) as [
              keyof typeof TYPE_META,
              (typeof TYPE_META)[keyof typeof TYPE_META],
            ][]
          ).map(([key, meta]) => (
            <li
              key={key}
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <span
                aria-hidden
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ background: meta.color }}
              />
              {meta.label}
            </li>
          ))}
          <li className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              aria-hidden
              className="h-2.5 w-2.5 shrink-0 rounded-sm border border-dashed border-muted-foreground"
            />
            In attesa di approvazione
          </li>
        </ul>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={CalendarOff}
            title="Nessuna assenza programmata"
            description={`Nessuno è in ferie, permesso o malattia a ${format(month, "MMMM yyyy", { locale: it })}.`}
          />
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <div className="min-w-[640px]">
              {/* Day header */}
              <div
                className="grid gap-px pl-28 sm:pl-40"
                style={{ gridTemplateColumns: `repeat(${days.length}, ${gridTemplate})` }}
              >
                {days.map((day) => {
                  const weekend = day.getDay() === 0 || day.getDay() === 6;
                  const holiday = isHoliday(day);
                  const isToday = isSameDay(day, today);
                  return (
                    <div
                      key={day.toISOString()}
                      title={holiday ? getHolidayName(day) : undefined}
                      className={cn(
                        "flex flex-col items-center rounded-t py-1 text-[10px] leading-tight",
                        (weekend || holiday) && "bg-muted/60",
                        isToday && "bg-foreground/10 font-semibold"
                      )}
                    >
                      <span className="text-muted-foreground">
                        {format(day, "EEEEE", { locale: it })}
                      </span>
                      <span
                        className={cn(
                          "tabular-nums",
                          isToday ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {day.getDate()}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* One row per person */}
              <div className="mt-1 space-y-1">
                {rows.map((row) => (
                  <div key={row.userId} className="flex items-center">
                    <div className="flex w-28 shrink-0 items-center gap-2 pr-3 sm:w-40">
                      <Avatar
                        src={row.userImage}
                        name={row.userName}
                        size="sm"
                      />
                      <span className="truncate text-sm font-medium">
                        {row.userName}
                      </span>
                    </div>

                    <div
                      className="relative grid flex-1 gap-px"
                      style={{
                        gridTemplateColumns: `repeat(${days.length}, ${gridTemplate})`,
                      }}
                    >
                      {/* Day background */}
                      {days.map((day) => {
                        const weekend = day.getDay() === 0 || day.getDay() === 6;
                        const holiday = isHoliday(day);
                        return (
                          <div
                            key={day.toISOString()}
                            className={cn(
                              "h-8 rounded-sm bg-muted/25",
                              (weekend || holiday) && "bg-muted/60"
                            )}
                          />
                        );
                      })}

                      {/* Absence bars, placed on the same grid */}
                      {row.items.map((absence) => {
                        const start = new Date(`${absence.startDate}T12:00:00`);
                        const end = new Date(`${absence.endDate}T12:00:00`);
                        const from = dayIndex(start, monthStart, monthEnd);
                        const to = dayIndex(end, monthStart, monthEnd);
                        const span = Math.max(to - from + 1, 1);
                        const meta = TYPE_META[absence.type];
                        const pending = absence.status === "PENDING";

                        return (
                          <div
                            key={absence.id}
                            className="row-start-1 flex items-center"
                            style={{
                              gridColumnStart: from,
                              gridColumnEnd: `span ${span}`,
                            }}
                          >
                            <div
                              title={`${row.userName} · ${meta.label} · ${formatRange(absence)}${pending ? " · in attesa" : ""}`}
                              className={cn(
                                "flex h-8 w-full items-center justify-center overflow-hidden rounded-sm px-1.5 text-[11px] font-medium",
                                pending
                                  ? "border border-dashed"
                                  : "text-white"
                              )}
                              style={
                                pending
                                  ? {
                                      borderColor: meta.color,
                                      background: `color-mix(in srgb, ${meta.color} 22%, transparent)`,
                                      color: meta.color,
                                    }
                                  : { background: meta.color }
                              }
                            >
                              {span >= 3 && (
                                <span className="truncate">{meta.label}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
