import { CopyStatus, LoanStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import type { CreateCopyInput, ListCopiesQuery, UpdateCopyInput } from './copies.schemas.js';

export async function listBookCopies(query: ListCopiesQuery) {
  const where: Prisma.BookCopyWhereInput = {};

  if (query.bookId) {
    where.bookId = query.bookId;
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.q && query.q.length > 0) {
    where.OR = [
      { copyCode: { contains: query.q, mode: 'insensitive' } },
      { book: { title: { contains: query.q, mode: 'insensitive' } } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [totalItems, items] = await Promise.all([
    prisma.bookCopy.count({ where }),
    prisma.bookCopy.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { copyCode: 'asc' },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            isbn: true,
            isArchived: true,
          },
        },
        loans: {
          where: { status: LoanStatus.ACTIVE },
          take: 1,
          include: {
            member: {
              select: {
                id: true,
                memberCode: true,
                user: { select: { fullName: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

  return {
    items: items.map((copy) => ({
      ...copy,
      activeLoan: copy.loans[0] ?? null,
    })),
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

export async function createBookCopy(input: CreateCopyInput, actorId: string) {
  const book = await prisma.book.findUnique({ where: { id: input.bookId } });
  if (!book) {
    throw new AppError('Book title not found', 404, 'BOOK_NOT_FOUND');
  }
  if (book.isArchived) {
    throw new AppError('Cannot add physical copies to an archived book', 400, 'BOOK_ARCHIVED');
  }

  const existingCode = await prisma.bookCopy.findUnique({ where: { copyCode: input.copyCode } });
  if (existingCode) {
    throw new AppError('A physical copy with this copyCode already exists', 409, 'COPY_CODE_EXISTS');
  }

  return prisma.$transaction(async (tx) => {
    const copy = await tx.bookCopy.create({
      data: {
        bookId: input.bookId,
        copyCode: input.copyCode,
        status: input.status,
        conditionNotes: input.conditionNotes || null,
      },
      include: {
        book: { select: { id: true, title: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'BOOK_COPY_CREATED',
        entityType: 'BookCopy',
        entityId: copy.id,
        metadata: { copyCode: copy.copyCode, bookId: copy.bookId, status: copy.status },
      },
    });

    return copy;
  });
}

export async function updateBookCopy(id: string, input: UpdateCopyInput, actorId: string) {
  const existing = await prisma.bookCopy.findUnique({
    where: { id },
    include: {
      loans: { where: { status: LoanStatus.ACTIVE }, take: 1 },
    },
  });

  if (!existing) {
    throw new AppError('Physical copy not found', 404, 'COPY_NOT_FOUND');
  }

  if (existing.loans.length > 0 && input.status && input.status !== CopyStatus.BORROWED) {
    throw new AppError(
      'Cannot manually change status of a copy that currently has an active loan; process a return instead',
      400,
      'COPY_HAS_ACTIVE_LOAN',
    );
  }

  if (existing.loans.length === 0 && input.status === CopyStatus.BORROWED) {
    throw new AppError(
      'Cannot set status to BORROWED directly; issue a loan through circulation instead',
      400,
      'USE_LOAN_CHECKOUT',
    );
  }

  if (input.copyCode && input.copyCode !== existing.copyCode) {
    const conflict = await prisma.bookCopy.findUnique({ where: { copyCode: input.copyCode } });
    if (conflict) {
      throw new AppError('Another copy already uses this copyCode', 409, 'COPY_CODE_EXISTS');
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.bookCopy.update({
      where: { id },
      data: {
        ...(input.copyCode !== undefined ? { copyCode: input.copyCode } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.conditionNotes !== undefined ? { conditionNotes: input.conditionNotes || null } : {}),
      },
      include: {
        book: { select: { id: true, title: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'BOOK_COPY_UPDATED',
        entityType: 'BookCopy',
        entityId: id,
        metadata: { copyCode: updated.copyCode, status: updated.status },
      },
    });

    return updated;
  });
}