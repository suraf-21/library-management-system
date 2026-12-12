import { CopyStatus, LoanStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import type { ListCatalogBooksQuery } from './catalog.schemas.js';

interface RawCopyRow {
  id: string;
  copyCode: string;
  status: CopyStatus;
  conditionNotes: string | null;
  acquiredAt: Date;
}

function summarizeCopies(copies: RawCopyRow[]) {
  const totalCopies = copies.length;
  const availableCopies = copies.filter((c) => c.status === CopyStatus.AVAILABLE).length;
  const borrowedCopies = copies.filter((c) => c.status === CopyStatus.BORROWED).length;
  const reservedCopies = copies.filter((c) => c.status === CopyStatus.RESERVED).length;

  return {
    totalCopies,
    availableCopies,
    borrowedCopies,
    reservedCopies,
    isAvailable: availableCopies > 0,
  };
}

export async function listCatalogBooks(query: ListCatalogBooksQuery) {
  const where: Prisma.BookWhereInput = {
    isArchived: false,
  };

  if (query.categoryId) {
    where.categoryId = query.categoryId;
  } else if (query.categorySlug) {
    where.category = { slug: query.categorySlug };
  }

  if (query.featuredOnly) {
    where.isFeatured = true;
  }

  if (query.availableOnly) {
    where.copies = {
      some: {
        status: CopyStatus.AVAILABLE,
      },
    };
  }

  if (query.q && query.q.length > 0) {
    const term = query.q;
    where.OR = [
      { title: { contains: term, mode: 'insensitive' } },
      { subtitle: { contains: term, mode: 'insensitive' } },
      { isbn: { contains: term, mode: 'insensitive' } },
      {
        authors: {
          some: {
            author: {
              name: { contains: term, mode: 'insensitive' },
            },
          },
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
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        authors: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        copies: {
          select: {
            id: true,
            copyCode: true,
            status: true,
            conditionNotes: true,
            acquiredAt: true,
          },
          orderBy: { copyCode: 'asc' },
        },
      },
    }),
  ]);

  const items = books.map((book) => ({
    id: book.id,
    title: book.title,
    subtitle: book.subtitle,
    isbn: book.isbn,
    description: book.description,
    publisher: book.publisher,
    publishedYear: book.publishedYear,
    language: book.language,
    pageCount: book.pageCount,
    coverImageUrl: book.coverImageUrl,
    isFeatured: book.isFeatured,
    createdAt: book.createdAt,
    category: book.category,
    authors: book.authors.map((ba) => ba.author),
    availability: summarizeCopies(book.copies),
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

export async function getCatalogBookById(bookId: string) {
  const book = await prisma.book.findFirst({
    where: {
      id: bookId,
      isArchived: false,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
        },
      },
      authors: {
        include: {
          author: {
            select: {
              id: true,
              name: true,
              bio: true,
            },
          },
        },
      },
      copies: {
        select: {
          id: true,
          copyCode: true,
          status: true,
          conditionNotes: true,
          acquiredAt: true,
        },
        orderBy: { copyCode: 'asc' },
      },
    },
  });

  if (!book) {
    throw new AppError('Book not found in catalog', 404, 'BOOK_NOT_FOUND');
  }

  return {
    id: book.id,
    title: book.title,
    subtitle: book.subtitle,
    isbn: book.isbn,
    description: book.description,
    publisher: book.publisher,
    publishedYear: book.publishedYear,
    language: book.language,
    pageCount: book.pageCount,
    coverImageUrl: book.coverImageUrl,
    isFeatured: book.isFeatured,
    createdAt: book.createdAt,
    category: book.category,
    authors: book.authors.map((ba) => ba.author),
    copies: book.copies,
    availability: summarizeCopies(book.copies),
  };
}

export async function listCatalogCategories() {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: {
      books: {
        where: { isArchived: false },
        select: {
          id: true,
          copies: {
            select: { status: true },
          },
        },
      },
    },
  });

  return categories.map((cat) => {
    const bookCount = cat.books.length;
    const availableCopies = cat.books.reduce(
      (sum, b) => sum + b.copies.filter((c) => c.status === CopyStatus.AVAILABLE).length,
      0,
    );

    return {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      bookCount,
      availableCopies,
    };
  });
}

export async function getPublicLibraryStats() {
  const [totalTitles, totalCopies, availableCopies, activeMembers, activeLoans] = await Promise.all([
    prisma.book.count({ where: { isArchived: false } }),
    prisma.bookCopy.count({ where: { book: { isArchived: false } } }),
    prisma.bookCopy.count({
      where: {
        status: CopyStatus.AVAILABLE,
        book: { isArchived: false },
      },
    }),
    prisma.member.count({ where: { membershipStatus: 'ACTIVE' } }),
    prisma.loan.count({ where: { status: LoanStatus.ACTIVE } }),
  ]);

  return {
    totalTitles,
    totalCopies,
    availableCopies,
    activeMembers,
    activeLoans,
  };
}