import { Badge } from "@/components/ui/badge";

/** Domain badges shared across dashboard screens. */

export function RoleBadge({ role }: { role: string }) {
  return role === "ADMIN" ? (
    <Badge variant="purple">Amministratore</Badge>
  ) : (
    <Badge variant="info">Dipendente</Badge>
  );
}

const statusConfig: Record<string, { label: string; variant: "warning" | "success" | "destructive" }> = {
  PENDING: { label: "In attesa", variant: "warning" },
  APPROVED: { label: "Approvata", variant: "success" },
  REJECTED: { label: "Rifiutata", variant: "destructive" },
};

export function RequestStatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] ?? {
    label: status,
    variant: "warning" as const,
  };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

const leaveTypeConfig: Record<string, { label: string; variant: "info" | "purple" | "warning" }> = {
  VACATION: { label: "Ferie", variant: "info" },
  SICKNESS: { label: "Malattia", variant: "purple" },
  PERMESSO: { label: "Permesso", variant: "warning" },
};

export function LeaveTypeBadge({ type }: { type: string }) {
  const config = leaveTypeConfig[type] ?? {
    label: type,
    variant: "info" as const,
  };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
