import { FineStatus, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import { resolveMemberForUser } from '../loans/loans.service.js';
import type {
  AssessLoanFineInput,
  ListFinesQuery,
  PayFineInput,
  WaiveFineInput,
} from './fines.schemas.js';

export async function listFines(
  query: ListFinesQuery,
  requester: { userId: string; role: UserRole },
) {
  const where: Prisma.FineWhereInput = {};

  if (requester.role === UserRole.MEMBER) {
    const member = await resolveMemberForUser(requester.userId);
    where.memberId = member.id;
  } else if (query.memberId) {
    where.memberId = query.memberId;
  }

  if (query.status) {
    where.status = query.status;
  }

  const skip = (query.page - 1) * query.limit;

  const [totalItems, fines] = await Promise.all([
    prisma.fine.count({ where }),
    prisma.fine.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { assessedAt: 'desc' },
      include: {
        member: {
          select: {
            id: true,
            memberCode: true,
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
        loan: {
          select: {
            id: true,
            dueDate: true,
            returnedAt: true,
            bookCopy: {
              select: {
                copyCode: true,
                book: { select: { id: true, title: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  const items = fines.map((f) => ({
    ...f,
    amount: Number(f.amountDue),
    paidAmount: Number(f.amountPaid),
    waivedReason: null as string | null,
    createdAt: f.assessedAt.toISOString(),
  }));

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

export async function assessFineForLoan(input: AssessLoanFineInput, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({
      where: { id: input.loanId },
      include: {
        member: { select: { id: true, memberCode: true } },
        bookCopy: { include: { book: { select: { title: true } } } },
      },
    });

    if (!loan) {
      throw new AppError('Loan not found', 404, 'LOAN_NOT_FOUND');
    }

    const referenceTime = loan.returnedAt ?? new Date();
    const diffMs = referenceTime.getTime() - loan.dueDate.getTime();
    const overdueDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    const amountDue = Number((overdueDays * input.dailyRate).toFixed(2));
    const reason =
      input.reason ||
      `Overdue loan (${overdueDays}d @ $${input.dailyRate.toFixed(2)}/day) for "${loan.bookCopy.book.title}"`;

    const fine = await tx.fine.create({
      data: {
        memberId: loan.memberId,
        loanId: loan.id,
        amountDue,
        amountPaid: 0,
        status: FineStatus.UNPAID,
        reason,
      },
      include: {
        member: {
          select: {
            id: true,
            memberCode: true,
            user: { select: { fullName: true, email: true } },
          },
        },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'FINE_ASSESSED',
        entityType: 'Fine',
        entityId: fine.id,
        metadata: {
          loanId: loan.id,
          overdueDays,
          amount: amountDue,
        },
      },
    });

    return {
      ...fine,
      amount: amountDue,
      paidAmount: 0,
      waivedReason: null as string | null,
      createdAt: fine.assessedAt.toISOString(),
    };
  });
}

export async function recordFinePayment(fineId: string, input: PayFineInput, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const fine = await tx.fine.findUnique({ where: { id: fineId } });
    if (!fine) {
      throw new AppError('Fine record not found', 404, 'FINE_NOT_FOUND');
    }

    if (fine.status === FineStatus.PAID || fine.status === FineStatus.WAIVED) {
      throw new AppError(`Fine is already ${fine.status}`, 400, 'FINE_ALREADY_CLOSED');
    }

    const currentAmount = Number(fine.amountDue);
    const currentPaid = Number(fine.amountPaid);
    const remaining = Number((currentAmount - currentPaid).toFixed(2));

    if (input.amount > remaining + 0.001) {
      throw new AppError(
        `Payment ($${input.amount.toFixed(2)}) exceeds remaining balance ($${remaining.toFixed(2)})`,
        400,
        'PAYMENT_EXCEEDS_BALANCE',
      );
    }

    const nextPaid = Number((currentPaid + input.amount).toFixed(2));
    const isSettled = nextPaid >= currentAmount - 0.001;

    const updated = await tx.fine.update({
      where: { id: fine.id },
      data: {
        amountPaid: nextPaid,
        status: isSettled ? FineStatus.PAID : FineStatus.PARTIALLY_PAID,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'FINE_PAYMENT_RECORDED',
        entityType: 'Fine',
        entityId: fine.id,
        metadata: {
          amountPaid: input.amount,
          paymentMethod: input.paymentMethod,
          nextPaid,
          status: updated.status,
          notes: input.notes ?? null,
        },
      },
    });

    return {
      ...updated,
      amount: Number(updated.amountDue),
      paidAmount: Number(updated.amountPaid),
      waivedReason: null as string | null,
      createdAt: updated.assessedAt.toISOString(),
    };
  });
}

export async function waiveFine(fineId: string, input: WaiveFineInput, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const fine = await tx.fine.findUnique({ where: { id: fineId } });
    if (!fine) {
      throw new AppError('Fine record not found', 404, 'FINE_NOT_FOUND');
    }

    if (fine.status === FineStatus.PAID || fine.status === FineStatus.WAIVED) {
      throw new AppError(`Fine is already ${fine.status}`, 400, 'FINE_ALREADY_CLOSED');
    }

    const updated = await tx.fine.update({
      where: { id: fine.id },
      data: {
        status: FineStatus.WAIVED,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'FINE_WAIVED',
        entityType: 'Fine',
        entityId: fine.id,
        metadata: { reason: input.reason },
      },
    });

    return {
      ...updated,
      amount: Number(updated.amountDue),
      paidAmount: Number(updated.amountPaid),
      waivedReason: input.reason,
      createdAt: updated.assessedAt.toISOString(),
    };
  });
}