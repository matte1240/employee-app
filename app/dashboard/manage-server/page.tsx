import type { Metadata } from "next";
import { ManageServer } from "@/components/dashboard/admin/manage-server";
import { getBranding } from "@/lib/branding/config";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `Gestione Server - ${getBranding().appName}`,
    description: "Database backup and restore management",
  };
}

// Auth + admin role enforced by proxy.ts
export default async function ManageServerPage() {
  return <ManageServer />;
}
