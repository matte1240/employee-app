"use client";

import { Avatar } from "@/components/ui/avatar";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationsBell, useNotifications } from "@/components/layout/notifications";
import { linksForRole } from "@/components/layout/nav-links";
import { cn } from "@/lib/utils";
import { LogOut, User } from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface SidebarProps {
  userRole: string;
  userName?: string | null;
  userEmail?: string | null;
  userImage?: string | null;
}

export default function Sidebar({
  userRole,
  userName,
  userEmail,
  userImage,
}: SidebarProps) {
  const pathname = usePathname();
  const { unreadCount } = useNotifications();
  const links = linksForRole(userRole);

  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setSigningOut(true);
    await signOut({ redirect: false });
    window.location.href = "/";
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border bg-background pl-safe md:flex">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link href="/dashboard" aria-label="Vai alla dashboard">
          <Logo className="h-8 w-auto" />
        </Link>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto scrollbar-thin px-3 py-2">
        {links.map((link) => {
          const isActive = pathname === link.href;
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="flex-1">{link.label}</span>
              {link.badge && unreadCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold leading-none text-destructive-foreground">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <div className="mb-2 flex items-center gap-1">
          <NotificationsBell />
          <ThemeToggle />
        </div>

        <div ref={menuRef} className="relative">
          {menuOpen && (
            <div className="absolute bottom-full left-0 z-50 mb-2 w-full rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95">
              <Link
                href="/dashboard/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent"
              >
                <User className="h-4 w-4 text-muted-foreground" aria-hidden />
                Profilo
              </Link>
              <button
                onClick={handleLogout}
                disabled={signingOut}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                {signingOut ? "Disconnessione…" : "Esci"}
              </button>
            </div>
          )}

          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-accent"
          >
            <Avatar src={userImage} name={userName ?? userEmail} size="md" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">
                {userName || userEmail}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {userRole === "ADMIN" ? "Amministratore" : "Dipendente"}
              </span>
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
