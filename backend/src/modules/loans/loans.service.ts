import {
  CopyStatus,
  LoanStatus,
  MembershipStatus,
  Prisma,
  ReservationStatus,
  UserRole,
} from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import type { CheckoutLoanInput, ListLoansQuery, ReturnLoanInput } from './loans.schemas.js';

const DEFAULT_LOAN_PERIOD_DAYS = 14;
const DEFAULT_MAX_ACTIVE_LOANS = 5;
const DEFAULT_MAX_RENEWALS = 2;
const DEFAULT_RESERVATION_HOLD_DAYS = 3;

const OPEN_RESERVATION_STATUSES: ReservationStatus[] = [
  ReservationStatus.PENDING,
  ReservationStatus.READY_FOR_PICKUP,
];

async function getActivePolicy() {
  return {
    loanPeriodDays: DEFAULT_LOAN_PERIOD_DAYS,
    maxActiveLoansPerMember: DEFAULT_MAX_ACTIVE_LOANS,
    maxRenewals: DEFAULT_MAX_RENEWALS,
    reservationHoldDays: DEFAULT_RESERVATION_HOLD_DAYS,
  };
}

export async function resolveMemberForUser(userId: string) {
  const member = await prisma.member.findUnique({
    where: { userId },
    include: {
      user: { select: { id: true, fullName: true, email: true, isActive: true, role: true } },
    },
  });
  if (!member) {
    throw new AppError('Member profile not found for this account', 404, 'MEMBER_PROFILE_NOT_FOUND');
  }
  return member;
}

export async function listLoans(
  query: ListLoansQuery,
  requester: { userId: string; role: UserRole },
) {
  const where: Prisma.LoanWhereInput = {};

  if (requester.role === UserRole.MEMBER) {
    const member = await resolveMemberForUser(requester.userId);
    where.memberId = member.id;
  } else if (query.memberId) {
    where.memberId = query.memberId;
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.q && query.q.length > 0) {
    where.OR = [
      { bookCopy: { copyCode: { contains: query.q, mode: 'insensitive' } } },
      { bookCopy: { book: { title: { contains: query.q, mode: 'insensitive' } } } },
      { member: { memberCode: { contains: query.q, mode: 'insensitive' } } },
      { member: { user: { fullName: { contains: query.q, mode: 'insensitive' } } } },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const now = new Date();

  const [totalItems, loans] = await Promise.all([
    prisma.loan.count({ where }),
    prisma.loan.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { borrowedAt: 'desc' },
      include: {
        member: {
          select: {
            id: true,
            memberCode: true,
            membershipStatus: true,
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
        bookCopy: {
          select: {
            id: true,
            copyCode: true,
            status: true,
            book: {
              select: {
                id: true,
                title: true,
                isbn: true,
                coverImageUrl: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const items = loans.map((loan) => {
    const isOverdue = loan.status === LoanStatus.ACTIVE && loan.dueDate < now;
    const daysOverdue = isOverdue
      ? Math.max(1, Math.ceil((now.getTime() - loan.dueDate.getTime()) / (1000 * 60 * 60 * 24)))
      : 0;
    return {
      ...loan,
      renewalCount: 0,
      isOverdue,
      daysOverdue,
    };
  });

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1,
    },
  };
}

export async function checkoutLoan(input: CheckoutLoanInput, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const policy = await getActivePolicy();
    const now = new Date();

    const member = await tx.member.findUnique({
      where: { id: input.memberId },
      include: { user: true },
    });
    if (!member) {
      throw new AppError('Member not found', 404, 'MEMBER_NOT_FOUND');
    }
    if (!member.user.isActive || member.membershipStatus !== MembershipStatus.ACTIVE) {
      throw new AppError(
        `Member account is ${member.membershipStatus.toLowerCase()} and cannot borrow books`,
        400,
        'MEMBER_INELIGIBLE',
      );
    }

    const activeLoans = await tx.loan.findMany({
      where: { memberId: member.id, status: LoanStatus.ACTIVE },
      select: { id: true, dueDate: true },
    });

    const hasOverdueLoan = activeLoans.some((l) => l.dueDate < now);
    if (hasOverdueLoan) {
      throw new AppError(
        'Member has an overdue loan and must return it before borrowing again',
        400,
        'MEMBER_HAS_OVERDUE_LOAN',
      );
    }

    const maxAllowed = member.maxActiveLoans ?? policy.maxActiveLoansPerMember;
    if (activeLoans.length >= maxAllowed) {
      throw new AppError(
        `Member has reached the active loan limit (${maxAllowed})`,
        400,
        'LOAN_LIMIT_REACHED',
      );
    }

    const copy = await tx.bookCopy.findUnique({
      where: { copyCode: input.copyCode },
      include: { book: true },
    });
    if (!copy) {
      throw new AppError(`Copy code ${input.copyCode} was not found`, 404, 'COPY_NOT_FOUND');
    }
    if (copy.book.isArchived) {
      throw new AppError('Cannot borrow copies of an archived book', 400, 'BOOK_ARCHIVED');
    }

    const matchingReservation = await tx.reservation.findFirst({
      where: {
        bookId: copy.bookId,
        memberId: member.id,
        status: { in: OPEN_RESERVATION_STATUSES },
      },
      orderBy: { createdAt: 'asc' },
    });

    if (copy.status === CopyStatus.AVAILABLE) {
      const totalAvailableCopies = await tx.bookCopy.count({
        where: { bookId: copy.bookId, status: CopyStatus.AVAILABLE },
      });
      const activeReservationsCount = await tx.reservation.count({
        where: {
          bookId: copy.bookId,
          status: { in: OPEN_RESERVATION_STATUSES },
          ...(matchingReservation ? { id: { not: matchingReservation.id } } : {}),
        },
      });
      if (!matchingReservation && totalAvailableCopies <= activeReservationsCount) {
        throw new AppError(
          'Remaining available copies are held for active reservations',
          409,
          'COPY_HELD_FOR_RESERVATION',
        );
      }
    } else if (copy.status === CopyStatus.RESERVED) {
      if (!matchingReservation) {
        throw new AppError(
          'This copy is reserved for another member in the hold queue',
          409,
          'COPY_RESERVED_BY_OTHER',
        );
      }
    } else {
      throw new AppError(
        `Copy ${copy.copyCode} is currently ${copy.status} and unavailable for checkout`,
        409,
        'COPY_UNAVAILABLE',
      );
    }

    const dueDate = new Date(now.getTime() + policy.loanPeriodDays * 24 * 60 * 60 * 1000);

    const loan = await tx.loan.create({
      data: {
        memberId: member.id,
        bookCopyId: copy.id,
        issuedById: actorId,
        borrowedAt: now,
        dueDate,
        status: LoanStatus.ACTIVE,
      },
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
            id: true,
            copyCode: true,
            book: { select: { id: true, title: true } },
          },
        },
      },
    });

    await tx.bookCopy.update({
      where: { id: copy.id },
      data: { status: CopyStatus.BORROWED },
    });

    if (matchingReservation) {
      await tx.reservation.update({
        where: { id: matchingReservation.id },
        data: { status: ReservationStatus.FULFILLED },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'LOAN_CHECKED_OUT',
        entityType: 'Loan',
        entityId: loan.id,
        metadata: {
          memberCode: member.memberCode,
          copyCode: copy.copyCode,
          dueDate: dueDate.toISOString(),
        },
      },
    });

    return { ...loan, renewalCount: 0 };
  });
}

export async function renewLoan(loanId: string, requester: { userId: string; role: UserRole }) {
  return prisma.$transaction(async (tx) => {
    const policy = await getActivePolicy();
    const now = new Date();

    const loan = await tx.loan.findUnique({
      where: { id: loanId },
      include: {
        member: { include: { user: true } },
        bookCopy: { include: { book: true } },
      },
    });

    if (!loan) {
      throw new AppError('Loan not found', 404, 'LOAN_NOT_FOUND');
    }

    if (requester.role === UserRole.MEMBER && loan.member.userId !== requester.userId) {
      throw new AppError('You cannot renew another member’s loan', 403, 'FORBIDDEN');
    }

    if (loan.status !== LoanStatus.ACTIVE) {
      throw new AppError('Only active loans can be renewed', 400, 'LOAN_NOT_ACTIVE');
    }

    if (loan.dueDate < now) {
      throw new AppError(
        'Overdue loans cannot be renewed; please return the book first',
        400,
        'LOAN_OVERDUE',
      );
    }

    if (!loan.member.user.isActive || loan.member.membershipStatus !== MembershipStatus.ACTIVE) {
      throw new AppError('Member account is not active', 400, 'MEMBER_INELIGIBLE');
    }

    const waitingQueue = await tx.reservation.count({
      where: {
        bookId: loan.bookCopy.bookId,
        status: { in: OPEN_RESERVATION_STATUSES },
      },
    });
    if (waitingQueue > 0) {
      throw new AppError(
        'Cannot renew while other members are waiting in the reservation queue',
        409,
        'RESERVATION_QUEUE_WAITING',
      );
    }

    const nextDueDate = new Date(
      loan.dueDate.getTime() + policy.loanPeriodDays * 24 * 60 * 60 * 1000,
    );

    const updated = await tx.loan.update({
      where: { id: loan.id },
      data: {
        dueDate: nextDueDate,
      },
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
            id: true,
            copyCode: true,
            book: { select: { id: true, title: true } },
          },
        },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: requester.userId,
        action: 'LOAN_RENEWED',
        entityType: 'Loan',
        entityId: loan.id,
        metadata: {
          renewalCount: 1,
          dueDate: nextDueDate.toISOString(),
        },
      },
    });

    return { ...updated, renewalCount: 1 };
  });
}

export async function returnLoan(loanId: string, input: ReturnLoanInput, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const policy = await getActivePolicy();
    const now = new Date();

    const loan = await tx.loan.findUnique({
      where: { id: loanId },
      include: {
        bookCopy: { include: { book: true } },
        member: { select: { id: true, memberCode: true } },
      },
    });

    if (!loan) {
      throw new AppError('Loan not found', 404, 'LOAN_NOT_FOUND');
    }

    if (loan.status !== LoanStatus.ACTIVE) {
      throw new AppError('This loan has already been closed', 400, 'LOAN_ALREADY_RETURNED');
    }

    const wasOverdue = loan.dueDate < now;
    const closedLoan = await tx.loan.update({
      where: { id: loan.id },
      data: {
        returnedAt: now,
        status: LoanStatus.RETURNED,
        returnedById: actorId,
      },
    });

    let nextCopyStatus: CopyStatus = CopyStatus.AVAILABLE;
    let promotedReservationId: string | null = null;

    if (input.markDamaged) {
      nextCopyStatus = CopyStatus.DAMAGED;
    } else if (!loan.bookCopy.book.isArchived) {
      const nextReservation = await tx.reservation.findFirst({
        where: {
          bookId: loan.bookCopy.bookId,
          status: ReservationStatus.PENDING,
        },
        orderBy: { createdAt: 'asc' },
      });

      if (nextReservation) {
        nextCopyStatus = CopyStatus.RESERVED;
        promotedReservationId = nextReservation.id;
        await tx.reservation.update({
          where: { id: nextReservation.id },
          data: {
            status: ReservationStatus.READY_FOR_PICKUP,
            expiresAt: new Date(now.getTime() + policy.reservationHoldDays * 24 * 60 * 60 * 1000),
          },
        });
      }
    }

    await tx.bookCopy.update({
      where: { id: loan.bookCopyId },
      data: {
        status: nextCopyStatus,
        ...(input.conditionNotes ? { conditionNotes: input.conditionNotes } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'LOAN_RETURNED',
        entityType: 'Loan',
        entityId: loan.id,
        metadata: {
          copyCode: loan.bookCopy.copyCode,
          wasOverdue,
          nextCopyStatus,
          promotedReservationId,
        },
      },
    });

    return {
      loan: closedLoan,
      copyStatus: nextCopyStatus,
      wasOverdue,
      promotedReservationId,
    };
  });
}