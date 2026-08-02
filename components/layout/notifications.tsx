"use client";

import { cn } from "@/lib/utils";
import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { format } from "date-fns";
import { it } from "date-fns/locale";

const POLL_INTERVAL_MS = 60_000;

interface NotificationItem {
  id: string;
  kind: "PENDING_REQUEST" | "REQUEST_OUTCOME";
  userName?: string;
  status?: "APPROVED" | "REJECTED";
  type: string;
  startDate: string;
  endDate: string;
  timestamp: string;
}

interface NotificationsState {
  items: NotificationItem[];
  unreadCount: number;
  isAdmin: boolean;
  markAllSeen: () => void;
  refresh: () => void;
}

const NotificationsContext = createContext<NotificationsState | null>(null);

function lastSeenKey(userId: string) {
  return `notif:lastSeen:${userId}`;
}

export function NotificationsProvider({
  children,
  role,
  userId,
  initialPendingCount = 0,
}: {
  children: ReactNode;
  role: string;
  userId: string;
  initialPendingCount?: number;
}) {
  const isAdmin = role === "ADMIN";
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [pendingCount, setPendingCount] = useState(initialPendingCount);
  const [lastSeen, setLastSeen] = useState<string | null>(null);

  useEffect(() => {
    setLastSeen(localStorage.getItem(lastSeenKey(userId)));
  }, [userId]);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items ?? []);
      setPendingCount(data.pendingCount ?? 0);
    } catch {
      // network failures are non-fatal for notifications
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, POLL_INTERVAL_MS);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  const markAllSeen = useCallback(() => {
    const now = new Date().toISOString();
    localStorage.setItem(lastSeenKey(userId), now);
    setLastSeen(now);
  }, [userId]);

  const unreadCount = useMemo(() => {
    if (isAdmin) {
      // For admins the actionable number is "requests still pending"
      return pendingCount;
    }
    if (!lastSeen) return items.length;
    return items.filter((i) => i.timestamp > lastSeen).length;
  }, [isAdmin, pendingCount, items, lastSeen]);

  const value = useMemo(
    () => ({ items, unreadCount, isAdmin, markAllSeen, refresh }),
    [items, unreadCount, isAdmin, markAllSeen, refresh]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsState {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error(
      "useNotifications must be used within NotificationsProvider"
    );
  }
  return ctx;
}

function formatRange(startDate: string, endDate: string): string {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const sameDay = start.toDateString() === end.toDateString();
  if (sameDay) return format(start, "d MMM", { locale: it });
  return `${format(start, "d MMM", { locale: it })} – ${format(end, "d MMM", {
    locale: it,
  })}`;
}

const typeLabels: Record<string, string> = {
  VACATION: "Ferie",
  SICKNESS: "Malattia",
  PERMESSO: "Permesso",
};

function notificationText(item: NotificationItem): string {
  const type = typeLabels[item.type] ?? item.type;
  const range = formatRange(item.startDate, item.endDate);
  if (item.kind === "PENDING_REQUEST") {
    return `${item.userName} ha richiesto ${type} (${range})`;
  }
  const outcome =
    item.status === "APPROVED" ? "è stata approvata" : "è stata rifiutata";
  return `La tua richiesta ${type} (${range}) ${outcome}`;
}

export function NotificationsBell({ className }: { className?: string }) {
  const { items, unreadCount, isAdmin, markAllSeen } = useNotifications();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !isAdmin) markAllSeen();
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        onClick={toggle}
        aria-label={
          unreadCount > 0
            ? `Notifiche, ${unreadCount} non lette`
            : "Notifiche"
        }
        aria-expanded={open}
        className="relative inline-flex items-center justify-center rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <Bell className="h-[1.2rem] w-[1.2rem]" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute bottom-full left-0 z-50 mb-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95 max-md:bottom-auto max-md:left-auto max-md:right-0 max-md:top-full max-md:mb-0 max-md:mt-2">
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="text-sm font-semibold">Notifiche</p>
            {!isAdmin && items.length > 0 && (
              <button
                onClick={markAllSeen}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Segna come lette
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              Nessuna notifica
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto scrollbar-thin">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={
                      isAdmin ? "/dashboard/admin" : "/dashboard/requests"
                    }
                    onClick={() => setOpen(false)}
                    className="block rounded-md px-2 py-2.5 text-sm transition-colors hover:bg-accent"
                  >
                    {notificationText(item)}
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {format(new Date(item.timestamp), "d MMM, HH:mm", {
                        locale: it,
                      })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
