import { getAuthSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import ActivityTracker from "@/components/features/activity-tracker";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import { NotificationsProvider } from "@/components/layout/notifications";
import { ConfirmProvider } from "@/components/ui/confirm-dialog";
import { ToastProvider } from "@/components/ui/toast";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Auth enforced by proxy.ts — session is guaranteed non-null here
  const session = (await getAuthSession())!;
  const isAdmin = session.user.role === "ADMIN";

  // Fresh user record (the JWT can hold a stale avatar) + initial badge count
  const [user, pendingCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, email: true, image: true, role: true },
    }),
    isAdmin
      ? prisma.leaveRequest.count({ where: { status: "PENDING" } })
      : Promise.resolve(0),
  ]);

  const role = user?.role ?? session.user.role;

  return (
    <ToastProvider>
      <ConfirmProvider>
        <NotificationsProvider
          role={role}
          userId={session.user.id}
          initialPendingCount={pendingCount}
        >
          <div className="min-h-screen bg-background">
            <ActivityTracker />
            <Sidebar
              userRole={role}
              userName={user?.name ?? session.user.name}
              userEmail={user?.email ?? session.user.email}
              userImage={user?.image}
            />
            <MobileNav
              userRole={role}
              userName={user?.name ?? session.user.name}
              userEmail={user?.email ?? session.user.email}
              userImage={user?.image}
            />
            <div className="md:pl-60">
              <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-8 lg:px-8">
                {children}
              </main>
            </div>
          </div>
        </NotificationsProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}
