import { getAuthSession } from "@/lib/auth";
import RequestsList from "@/components/dashboard/employee/requests-list";
import { PageHeader } from "@/components/layout/page-header";

export default async function RequestsPage() {
  // Auth enforced by proxy.ts — session is guaranteed non-null here
  const session = (await getAuthSession())!;

  const isAdmin = session.user.role === "ADMIN";

  return (
    <div>
      <PageHeader
        title="Richieste"
        description={
          isAdmin
            ? "Approva, modifica ed elimina le richieste dei dipendenti."
            : "Le tue richieste di ferie e permessi."
        }
      />
      <RequestsList isAdmin={isAdmin} />
    </div>
  );
}
