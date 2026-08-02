import {
  Calendar,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LucideIcon,
  Server,
  User,
  Users,
} from "lucide-react";

export interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shows the pending-requests badge on this item */
  badge?: boolean;
}

export const adminLinks: NavLink[] = [
  { href: "/dashboard/admin", label: "Panoramica", icon: LayoutDashboard },
  { href: "/dashboard/users", label: "Utenti", icon: Users },
  { href: "/dashboard/calendar", label: "Calendario", icon: Calendar },
  { href: "/dashboard/reports", label: "Report", icon: FileText },
  {
    href: "/dashboard/requests",
    label: "Richieste",
    icon: ClipboardList,
    badge: true,
  },
  { href: "/dashboard/manage-server", label: "Server", icon: Server },
];

export const employeeLinks: NavLink[] = [
  { href: "/dashboard/calendar", label: "Calendario", icon: Calendar },
  { href: "/dashboard/reports", label: "Report", icon: FileText },
  { href: "/dashboard/requests", label: "Richieste", icon: ClipboardList },
  { href: "/dashboard/profile", label: "Profilo", icon: User },
];

export function linksForRole(role: string): NavLink[] {
  return role === "ADMIN" ? adminLinks : employeeLinks;
}
