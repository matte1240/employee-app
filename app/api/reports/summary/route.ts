import prisma from "@/lib/prisma";
import { getRequiredSession, isAdmin } from "@/lib/api-middleware";
import {
  successResponse,
  badRequestResponse,
  handleError,
} from "@/lib/api-responses";

export const dynamic = "force-dynamic";

const MONTH_PATTERN = /^\d{4}-\d{2}$/;

type MonthlyRow = {
  month: Date;
  regular: number | null;
  overtime: number | null;
  permesso: number | null;
  sickness: number | null;
  vacation: number | null;
};

function monthRange(month: string): { from: Date; to: Date } {
  const [year, m] = month.split("-").map(Number);
  return {
    from: new Date(year, m - 1, 1, 0, 0, 0, 0),
    to: new Date(year, m, 0, 23, 59, 59, 999),
  };
}

/**
 * Report aggregates computed in the database.
 *
 * ?month=YYYY-MM        per-user totals for that month (+ overall totals)
 * ?months=N[&userId=]   monthly series for the last N months (trend charts)
 *
 * Employees always see their own data; the userId param is ignored for them.
 */
export async function GET(req: Request) {
  const session = await getRequiredSession();
  const admin = isAdmin(session);

  try {
    const { searchParams } = new URL(req.url);
    const monthsParam = searchParams.get("months");

    if (monthsParam) {
      const months = Math.min(Math.max(parseInt(monthsParam, 10) || 6, 1), 24);
      const requestedUserId = searchParams.get("userId");
      const userId = admin ? requestedUserId : session.user.id;

      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      start.setMonth(start.getMonth() - (months - 1));

      // One grouped query; workdate_idx covers the range scan
      const rows = userId
        ? await prisma.$queryRaw<MonthlyRow[]>`
            SELECT date_trunc('month', "workDate") AS month,
                   SUM("hoursWorked")::float AS regular,
                   SUM("overtimeHours")::float AS overtime,
                   SUM("permessoHours" + "permesso104Hours")::float AS permesso,
                   SUM("sicknessHours")::float AS sickness,
                   SUM("vacationHours")::float AS vacation
            FROM "TimeEntry"
            WHERE "workDate" >= ${start} AND "userId" = ${userId}
            GROUP BY 1
            ORDER BY 1 ASC`
        : await prisma.$queryRaw<MonthlyRow[]>`
            SELECT date_trunc('month', "workDate") AS month,
                   SUM("hoursWorked")::float AS regular,
                   SUM("overtimeHours")::float AS overtime,
                   SUM("permessoHours" + "permesso104Hours")::float AS permesso,
                   SUM("sicknessHours")::float AS sickness,
                   SUM("vacationHours")::float AS vacation
            FROM "TimeEntry"
            WHERE "workDate" >= ${start}
            GROUP BY 1
            ORDER BY 1 ASC`;

      const byMonth = new Map(
        rows.map((r) => [
          `${r.month.getFullYear()}-${String(r.month.getMonth() + 1).padStart(2, "0")}`,
          r,
        ])
      );

      // Emit every month in range, including the empty ones
      const series = Array.from({ length: months }, (_, i) => {
        const d = new Date(start);
        d.setMonth(start.getMonth() + i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const row = byMonth.get(key);
        return {
          month: key,
          regular: row?.regular ?? 0,
          overtime: row?.overtime ?? 0,
          permesso: row?.permesso ?? 0,
          sickness: row?.sickness ?? 0,
          vacation: row?.vacation ?? 0,
        };
      });

      return successResponse({ series });
    }

    const month = searchParams.get("month");
    if (!month || !MONTH_PATTERN.test(month)) {
      return badRequestResponse("Parametro 'month' mancante o non valido (YYYY-MM)");
    }

    const { from, to } = monthRange(month);
    const userFilter = admin ? {} : { userId: session.user.id };

    const [grouped, users] = await Promise.all([
      prisma.timeEntry.groupBy({
        by: ["userId"],
        where: { workDate: { gte: from, lte: to }, ...userFilter },
        _sum: {
          hoursWorked: true,
          overtimeHours: true,
          permessoHours: true,
          permesso104Hours: true,
          sicknessHours: true,
          vacationHours: true,
          paternityHours: true,
        },
      }),
      prisma.user.findMany({
        where: admin ? {} : { id: session.user.id },
        orderBy: { name: "asc" },
        select: { id: true, name: true, email: true },
      }),
    ]);

    const num = (d: unknown) => (d ? parseFloat(d.toString()) : 0);
    const sums = new Map(grouped.map((g) => [g.userId, g._sum]));

    const rows = users.map((u) => {
      const s = sums.get(u.id);
      const regular = num(s?.hoursWorked);
      const overtime = num(s?.overtimeHours);
      const permesso = num(s?.permessoHours);
      const permesso104 = num(s?.permesso104Hours);
      const sickness = num(s?.sicknessHours);
      const vacation = num(s?.vacationHours);
      const paternity = num(s?.paternityHours);
      return {
        userId: u.id,
        name: u.name ?? u.email,
        email: u.email,
        regular,
        overtime,
        permesso,
        permesso104,
        sickness,
        vacation,
        paternity,
        total: regular + overtime,
      };
    });

    const totals = rows.reduce(
      (acc, r) => ({
        regular: acc.regular + r.regular,
        overtime: acc.overtime + r.overtime,
        permesso: acc.permesso + r.permesso + r.permesso104,
        sickness: acc.sickness + r.sickness,
        vacation: acc.vacation + r.vacation,
        paternity: acc.paternity + r.paternity,
        total: acc.total + r.total,
      }),
      {
        regular: 0,
        overtime: 0,
        permesso: 0,
        sickness: 0,
        vacation: 0,
        paternity: 0,
        total: 0,
      }
    );

    return successResponse({ month, users: rows, totals });
  } catch (error) {
    return handleError(error, "GET /api/reports/summary");
  }
}
