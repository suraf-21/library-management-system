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
import { resolveMemberForUser } from '../loans/loans.service.js';
import type { CreateReservationInput, ListReservationsQuery } from './reservations.schemas.js';

const OPEN_RESERVATION_STATUSES: ReservationStatus[] = [
  ReservationStatus.PENDING,
  ReservationStatus.READY_FOR_PICKUP,
];

export async function listReservations(
  query: ListReservationsQuery,
  requester: { userId: string; role: UserRole },
) {
  const where: Prisma.ReservationWhereInput = {};

  if (requester.role === UserRole.MEMBER) {
    const member = await resolveMemberForUser(requester.userId);
    where.memberId = member.id;
  } else if (query.memberId) {
    where.memberId = query.memberId;
  }

  if (query.status) {
    where.status = query.status;
  }
  if (query.bookId) {
    where.bookId = query.bookId;
  }

  const reservations = await prisma.reservation.findMany({
    where,
    orderBy: { createdAt: 'asc' },
    include: {
      book: {
        select: {
          id: true,
          title: true,
          isbn: true,
          coverImageUrl: true,
        },
      },
      member: {
        select: {
          id: true,
          memberCode: true,
          membershipStatus: true,
          user: { select: { id: true, fullName: true, email: true } },
        },
      },
    },
  });

  const activeCountsByBook = new Map<string, number>();
  return reservations.map((r) => {
    let queuePosition: number | null = null;
    if (
      r.status === ReservationStatus.PENDING ||
      r.status === ReservationStatus.READY_FOR_PICKUP
    ) {
      const nextPos = (activeCountsByBook.get(r.bookId) ?? 0) + 1;
      activeCountsByBook.set(r.bookId, nextPos);
      queuePosition = nextPos;
    }
    return {
      ...r,
      queuePosition,
    };
  });
}

export async function createReservation(
  input: CreateReservationInput,
  requester: { userId: string; role: UserRole },
) {
  return prisma.$transaction(async (tx) => {
    const targetMember =
      requester.role === UserRole.MEMBER || !input.memberId
        ? await tx.member.findUnique({
            where: { userId: requester.userId },
            include: { user: true },
          })
        : await tx.member.findUnique({
            where: { id: input.memberId },
            include: { user: true },
          });

    if (!targetMember) {
      throw new AppError('Member profile not found', 404, 'MEMBER_NOT_FOUND');
    }
    if (!targetMember.user.isActive || targetMember.membershipStatus !== MembershipStatus.ACTIVE) {
      throw new AppError('Member account is not active', 400, 'MEMBER_INELIGIBLE');
    }

    const book = await tx.book.findUnique({ where: { id: input.bookId } });
    if (!book || book.isArchived) {
      throw new AppError('Book not found or archived', 404, 'BOOK_NOT_FOUND');
    }

    const duplicateReservation = await tx.reservation.findFirst({
      where: {
        bookId: book.id,
        memberId: targetMember.id,
        status: { in: OPEN_RESERVATION_STATUSES },
      },
    });
    if (duplicateReservation) {
      throw new AppError(
        'You already have an active reservation for this book',
        409,
        'DUPLICATE_RESERVATION',
      );
    }

    const activeLoanForBook = await tx.loan.findFirst({
      where: {
        memberId: targetMember.id,
        status: LoanStatus.ACTIVE,
        bookCopy: { bookId: book.id },
      },
    });
    if (activeLoanForBook) {
      throw new AppError(
        'You already have an active loan for this book',
        400,
        'ALREADY_BORROWED_BOOK',
      );
    }

    const queueAhead = await tx.reservation.count({
      where: { bookId: book.id, status: { in: OPEN_RESERVATION_STATUSES } },
    });
    const nextQueuePosition = queueAhead + 1;

    const reservation = await tx.reservation.create({
      data: {
        bookId: book.id,
        memberId: targetMember.id,
        queuePosition: nextQueuePosition,
        status: ReservationStatus.PENDING,
      },
      include: {
        book: { select: { id: true, title: true } },
        member: {
          select: {
            id: true,
            memberCode: true,
            user: { select: { fullName: true } },
          },
        },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: requester.userId,
        action: 'RESERVATION_CREATED',
        entityType: 'Reservation',
        entityId: reservation.id,
        metadata: {
          bookId: book.id,
          memberCode: targetMember.memberCode,
          queuePosition: nextQueuePosition,
        },
      },
    });

    return {
      ...reservation,
      queuePosition: nextQueuePosition,
    };
  });
}

export async function cancelReservation(
  reservationId: string,
  requester: { userId: string; role: UserRole },
) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
      include: { member: true },
    });

    if (!reservation) {
      throw new AppError('Reservation not found', 404, 'RESERVATION_NOT_FOUND');
    }

    if (requester.role === UserRole.MEMBER && reservation.member.userId !== requester.userId) {
      throw new AppError('You cannot cancel another member’s reservation', 403, 'FORBIDDEN');
    }

    if (
      reservation.status !== ReservationStatus.PENDING &&
      reservation.status !== ReservationStatus.READY_FOR_PICKUP
    ) {
      throw new AppError(
        'Only active reservations can be cancelled',
        400,
        'RESERVATION_NOT_ACTIVE',
      );
    }

    const cancelled = await tx.reservation.update({
      where: { id: reservation.id },
      data: {
        status: ReservationStatus.CANCELLED,
      },
    });

    const remainingActive = await tx.reservation.count({
      where: { bookId: reservation.bookId, status: { in: OPEN_RESERVATION_STATUSES } },
    });

    if (remainingActive === 0) {
      const heldCopy = await tx.bookCopy.findFirst({
        where: { bookId: reservation.bookId, status: CopyStatus.RESERVED },
      });
      if (heldCopy) {
        await tx.bookCopy.update({
          where: { id: heldCopy.id },
          data: { status: CopyStatus.AVAILABLE },
        });
      }
    }

    await tx.auditLog.create({
      data: {
        actorId: requester.userId,
        action: 'RESERVATION_CANCELLED',
        entityType: 'Reservation',
        entityId: reservation.id,
        metadata: { bookId: reservation.bookId },
      },
    });

    return cancelled;
  });
}