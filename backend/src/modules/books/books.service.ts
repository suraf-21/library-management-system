import { CopyStatus, LoanStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import type { CreateBookInput, ListAdminBooksQuery, UpdateBookInput } from './books.schemas.js';

export async function listAdminBooks(query: ListAdminBooksQuery) {
  const where: Prisma.BookWhereInput = {};

  if (!query.includeArchived) {
    where.isArchived = false;
  }

  if (query.categoryId) {
    where.categoryId = query.categoryId;
  }

  if (query.q && query.q.length > 0) {
    where.OR = [
      { title: { contains: query.q, mode: 'insensitive' } },
      { subtitle: { contains: query.q, mode: 'insensitive' } },
      { isbn: { contains: query.q, mode: 'insensitive' } },
      {
        authors: {
          some: { author: { name: { contains: query.q, mode: 'insensitive' } } },
        },
      },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [totalItems, books] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        authors: {
          include: {
            author: { select: { id: true, name: true } },
          },
        },
        copies: {
          select: { id: true, copyCode: true, status: true },
        },
      },
    }),
  ]);

  const items = books.map((book) => {
    const totalCopies = book.copies.length;
    const availableCopies = book.copies.filter((c) => c.status === CopyStatus.AVAILABLE).length;
    const borrowedCopies = book.copies.filter((c) => c.status === CopyStatus.BORROWED).length;

    return {
      ...book,
      authors: book.authors.map((a) => a.author),
      availability: {
        totalCopies,
        availableCopies,
        borrowedCopies,
      },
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

export async function getAdminBookById(id: string) {
  const book = await prisma.book.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      authors: { include: { author: { select: { id: true, name: true } } } },
      copies: { orderBy: { copyCode: 'asc' } },
    },
  });

  if (!book) {
    throw new AppError('Book not found', 404, 'BOOK_NOT_FOUND');
  }

  return {
    ...book,
    authors: book.authors.map((a) => a.author),
  };
}

export async function createBook(input: CreateBookInput, actorId: string) {
  if (input.isbn) {
    const existingIsbn = await prisma.book.findUnique({ where: { isbn: input.isbn } });
    if (existingIsbn) {
      throw new AppError('Another book with this ISBN already exists', 409, 'ISBN_EXISTS');
    }
  }

  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) {
    throw new AppError('Selected category does not exist', 400, 'INVALID_CATEGORY');
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.book.create({
      data: {
        title: input.title,
        subtitle: input.subtitle || null,
        isbn: input.isbn ?? null,
        description: input.description || null,
        publisher: input.publisher || null,
        publishedYear: input.publishedYear ?? null,
        language: input.language,
        pageCount: input.pageCount ?? null,
        coverImageUrl: input.coverImageUrl || null,
        isFeatured: input.isFeatured,
        categoryId: input.categoryId,
        authors: {
          create: input.authorIds.map((authorId) => ({ authorId })),
        },
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        authors: { include: { author: { select: { id: true, name: true } } } },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'BOOK_CREATED',
        entityType: 'Book',
        entityId: created.id,
        metadata: { title: created.title, isbn: created.isbn },
      },
    });

    return {
      ...created,
      authors: created.authors.map((a) => a.author),
    };
  });
}

export async function updateBook(id: string, input: UpdateBookInput, actorId: string) {
  const existing = await prisma.book.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Book not found', 404, 'BOOK_NOT_FOUND');
  }

  if (input.isbn) {
    const conflict = await prisma.book.findFirst({
      where: { isbn: input.isbn, id: { not: id } },
    });
    if (conflict) {
      throw new AppError('Another book already uses this ISBN', 409, 'ISBN_EXISTS');
    }
  }

  return prisma.$transaction(async (tx) => {
    if (input.authorIds) {
      await tx.bookAuthor.deleteMany({ where: { bookId: id } });
    }

    const updated = await tx.book.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.subtitle !== undefined ? { subtitle: input.subtitle || null } : {}),
        ...(input.isbn !== undefined ? { isbn: input.isbn ?? null } : {}),
        ...(input.description !== undefined ? { description: input.description || null } : {}),
        ...(input.publisher !== undefined ? { publisher: input.publisher || null } : {}),
        ...(input.publishedYear !== undefined ? { publishedYear: input.publishedYear ?? null } : {}),
        ...(input.language !== undefined ? { language: input.language } : {}),
        ...(input.pageCount !== undefined ? { pageCount: input.pageCount ?? null } : {}),
        ...(input.coverImageUrl !== undefined ? { coverImageUrl: input.coverImageUrl || null } : {}),
        ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
        ...(input.isArchived !== undefined ? { isArchived: input.isArchived } : {}),
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.authorIds
          ? {
              authors: {
                create: input.authorIds.map((authorId) => ({ authorId })),
              },
            }
          : {}),
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        authors: { include: { author: { select: { id: true, name: true } } } },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'BOOK_UPDATED',
        entityType: 'Book',
        entityId: id,
        metadata: { title: updated.title, isArchived: updated.isArchived },
      },
    });

    return {
      ...updated,
      authors: updated.authors.map((a) => a.author),
    };
  });
}

export async function archiveBook(id: string, actorId: string) {
  const existing = await prisma.book.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Book not found', 404, 'BOOK_NOT_FOUND');
  }

  const activeLoans = await prisma.loan.count({
    where: {
      bookCopy: { bookId: id },
      status: LoanStatus.ACTIVE,
    },
  });

  if (activeLoans > 0) {
    throw new AppError(
      'Cannot archive a book while physical copies are actively borrowed',
      400,
      'BOOK_HAS_ACTIVE_LOANS',
    );
  }

  return prisma.$transaction(async (tx) => {
    const archived = await tx.book.update({
      where: { id },
      data: { isArchived: true, isFeatured: false },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'BOOK_ARCHIVED',
        entityType: 'Book',
        entityId: id,
        metadata: { title: existing.title },
      },
    });

    return archived;
  });
}

export async function attachBookCover(id: string, coverImageUrl: string, actorId: string) {
  const existing = await prisma.book.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Book not found', 404, 'BOOK_NOT_FOUND');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.book.update({
      where: { id },
      data: { coverImageUrl },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'BOOK_COVER_UPLOADED',
        entityType: 'Book',
        entityId: id,
        metadata: { coverImageUrl },
      },
    });

    return updated;
  });
}