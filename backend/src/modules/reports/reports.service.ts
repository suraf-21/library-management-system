import { CopyStatus, FineStatus, LoanStatus, ReservationStatus } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export async function getReportsSummary() {
  const now = new Date();

  const [
    totalBooks,
    totalCopies,
    availableCopies,
    activeLoansCount,
    overdueLoansList,
    openReservationsCount,
    unpaidFines,
    notificationsCount,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.book.count({ where: { isArchived: false } }),
    prisma.bookCopy.count(),
    prisma.bookCopy.count({ where: { status: CopyStatus.AVAILABLE } }),
    prisma.loan.count({ where: { status: LoanStatus.ACTIVE } }),
    prisma.loan.findMany({
      where: { status: LoanStatus.ACTIVE, dueDate: { lt: now } },
      orderBy: { dueDate: 'asc' },
      take: 25,
      include: {
        member: {
          select: {
            id: true,
            memberCode: true,
            user: { select: { fullName: true, email: true } },
          },
        },
        bookCopy: {
          select: {
            copyCode: true,
            book: { select: { id: true, title: true } },
          },
        },
      },
    }),
    prisma.reservation.count({
      where: {
        status: { in: [ReservationStatus.PENDING, ReservationStatus.READY_FOR_PICKUP] },
      },
    }),
    prisma.fine.findMany({
      where: { status: { in: [FineStatus.UNPAID, FineStatus.PARTIALLY_PAID] } },
      select: { amountDue: true, amountPaid: true },
    }),
    prisma.notification.count(),
    prisma.auditLog.findMany({
      take: 15,
      orderBy: { createdAt: 'desc' },
      include: {
        actor: { select: { fullName: true, email: true, role: true } },
      },
    }),
  ]);

  const outstandingFineBalance = Number(
    unpaidFines
      .reduce(
        (sum, f) => sum + Math.max(0, Number(f.amountDue) - Number(f.amountPaid)),
        0,
      )
      .toFixed(2),
  );

  const overdueLoans = overdueLoansList.map((loan) => ({
    ...loan,
    daysOverdue: Math.max(
      1,
      Math.ceil((now.getTime() - loan.dueDate.getTime()) / (1000 * 60 * 60 * 24)),
    ),
  }));

  return {
    generatedAt: now.toISOString(),
    kpis: {
      totalBooks,
      totalCopies,
      availableCopies,
      activeLoansCount,
      overdueLoansCount: overdueLoans.length,
      openReservationsCount,
      outstandingFineBalance,
      notificationsCount,
    },
    overdueLoans,
    recentAuditLogs,
  };
}