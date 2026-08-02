import prisma from "@/lib/prisma";
import { getRequiredSession, isAdmin } from "@/lib/api-middleware";
import { successResponse, handleError } from "@/lib/api-responses";

export const dynamic = "force-dynamic";

/**
 * In-app notifications, derived from LeaveRequest state (no extra table):
 * - admin: pending requests awaiting a decision
 * - employee: outcomes of own requests decided in the last 30 days
 */
export async function GET() {
  const session = await getRequiredSession();

  try {
    if (isAdmin(session)) {
      const [pendingCount, pending] = await Promise.all([
        prisma.leaveRequest.count({ where: { status: "PENDING" } }),
        prisma.leaveRequest.findMany({
          where: { status: "PENDING" },
          orderBy: { createdAt: "desc" },
          take: 15,
          select: {
            id: true,
            type: true,
            startDate: true,
            endDate: true,
            createdAt: true,
            user: { select: { name: true, email: true } },
          },
        }),
      ]);

      return successResponse({
        pendingCount,
        items: pending.map((r) => ({
          id: r.id,
          kind: "PENDING_REQUEST" as const,
          userName: r.user.name ?? r.user.email,
          type: r.type,
          startDate: r.startDate.toISOString(),
          endDate: r.endDate.toISOString(),
          timestamp: r.createdAt.toISOString(),
        })),
      });
    }

    const since = new Date();
    since.setDate(since.getDate() - 30);

    const decided = await prisma.leaveRequest.findMany({
      where: {
        userId: session.user.id,
        status: { in: ["APPROVED", "REJECTED"] },
        updatedAt: { gte: since },
      },
      orderBy: { updatedAt: "desc" },
      take: 15,
      select: {
        id: true,
        type: true,
        status: true,
        startDate: true,
        endDate: true,
        updatedAt: true,
      },
    });

    return successResponse({
      pendingCount: 0,
      items: decided.map((r) => ({
        id: r.id,
        kind: "REQUEST_OUTCOME" as const,
        status: r.status,
        type: r.type,
        startDate: r.startDate.toISOString(),
        endDate: r.endDate.toISOString(),
        timestamp: r.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    return handleError(error, "GET /api/notifications");
  }
}
