"use client";

import { Avatar } from "@/components/ui/avatar";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  NotificationsBell,
  useNotifications,
} from "@/components/layout/notifications";
import { adminLinks, employeeLinks, NavLink } from "@/components/layout/nav-links";
import { cn } from "@/lib/utils";
import { LogOut, MoreHorizontal, User, X } from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

interface MobileNavProps {
  userRole: string;
  userName?: string | null;
  userEmail?: string | null;
  userImage?: string | null;
}

export default function MobileNav({
  userRole,
  userName,
  userEmail,
  userImage,
}: MobileNavProps) {
  const pathname = usePathname();
  const { unreadCount } = useNotifications();
  const isAdmin = userRole === "ADMIN";

  // Bottom bar holds at most 4 items + "Altro"; the rest go in the sheet.
  const barLinks: NavLink[] = isAdmin
    ? adminLinks.filter((l) =>
        ["/dashboard/admin", "/dashboard/users", "/dashboard/calendar", "/dashboard/requests"].includes(l.href)
      )
    : employeeLinks.filter((l) => l.href !== "/dashboard/profile");
  const sheetLinks: NavLink[] = isAdmin
    ? adminLinks.filter((l) => !barLinks.includes(l))
    : [];

  const [sheetOpen, setSheetOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [sheetOpen]);

  const handleLogout = async () => {
    setSigningOut(true);
    await signOut({ redirect: false });
    window.location.href = "/";
  };

  const sheetNeeded = true;

  return (
    <>
      {/* Slim top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 pt-safe backdrop-blur md:hidden">
        <Link href="/dashboard" aria-label="Vai alla dashboard">
          <Logo className="h-7 w-auto" />
        </Link>
        <div className="flex items-center gap-1">
          <NotificationsBell />
          <ThemeToggle />
        </div>
      </header>

      {/* Bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-safe backdrop-blur md:hidden">
        <div className="flex h-16 items-stretch">
          {barLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {link.label}
                {link.badge && unreadCount > 0 && (
                  <span className="absolute left-1/2 top-1.5 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>
            );
          })}

          {sheetNeeded && (
            <button
              onClick={() => setSheetOpen(true)}
              aria-expanded={sheetOpen}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                sheetOpen ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden />
              Altro
            </button>
          )}
        </div>
      </nav>

      {/* "Altro" bottom sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-foreground/40"
            onClick={() => setSheetOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-xl border-t border-border bg-background p-4 pb-safe shadow-lg animate-in slide-in-from-bottom duration-200">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar src={userImage} name={userName ?? userEmail} size="md" />
                <div>
                  <p className="text-sm font-medium">{userName || userEmail}</p>
                  <p className="text-xs text-muted-foreground">
                    {isAdmin ? "Amministratore" : "Dipendente"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSheetOpen(false)}
                aria-label="Chiudi menu"
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-0.5">
              {sheetLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setSheetOpen(false)}
                    className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/dashboard/profile"
                onClick={() => setSheetOpen(false)}
                className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <User className="h-4 w-4" aria-hidden />
                Profilo
              </Link>
              <button
                onClick={handleLogout}
                disabled={signingOut}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                {signingOut ? "Disconnessione…" : "Esci"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
