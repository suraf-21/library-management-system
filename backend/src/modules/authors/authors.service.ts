import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import type { CreateAuthorInput, UpdateAuthorInput } from './authors.schemas.js';

export async function listAuthors(q?: string) {
  const authors = await prisma.author.findMany({
    where: q ? { name: { contains: q, mode: 'insensitive' } } : undefined,
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { books: true },
      },
    },
  });

  return authors.map((a) => ({
    id: a.id,
    name: a.name,
    bio: a.bio,
    bookCount: a._count.books,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  }));
}

export async function createAuthor(input: CreateAuthorInput, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const author = await tx.author.create({
      data: {
        name: input.name,
        bio: input.bio || null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'AUTHOR_CREATED',
        entityType: 'Author',
        entityId: author.id,
        metadata: { name: author.name },
      },
    });

    return author;
  });
}

export async function updateAuthor(id: string, input: UpdateAuthorInput, actorId: string) {
  const existing = await prisma.author.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Author not found', 404, 'AUTHOR_NOT_FOUND');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.author.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.bio !== undefined ? { bio: input.bio || null } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'AUTHOR_UPDATED',
        entityType: 'Author',
        entityId: id,
        metadata: { name: updated.name },
      },
    });

    return updated;
  });
}

export async function deleteAuthor(id: string, actorId: string) {
  const existing = await prisma.author.findUnique({
    where: { id },
    include: { _count: { select: { books: true } } },
  });
  if (!existing) {
    throw new AppError('Author not found', 404, 'AUTHOR_NOT_FOUND');
  }
  if (existing._count.books > 0) {
    throw new AppError(
      'Cannot delete an author who is linked to existing books',
      400,
      'AUTHOR_IN_USE',
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.author.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId,
        action: 'AUTHOR_DELETED',
        entityType: 'Author',
        entityId: id,
        metadata: { name: existing.name },
      },
    });
  });
}