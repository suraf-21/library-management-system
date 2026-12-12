import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import type { CreateCategoryInput, UpdateCategoryInput } from './categories.schemas.js';

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function listCategoriesAdmin() {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { books: true },
      },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    bookCount: c._count.books,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  }));
}

export async function createCategory(input: CreateCategoryInput, actorId: string) {
  const slug = input.slug || toSlug(input.name);
  if (!slug) {
    throw new AppError('Unable to derive a valid slug from category name', 400, 'INVALID_SLUG');
  }

  const existing = await prisma.category.findFirst({
    where: { OR: [{ name: input.name }, { slug }] },
  });
  if (existing) {
    throw new AppError('A category with this name or slug already exists', 409, 'CATEGORY_EXISTS');
  }

  return prisma.$transaction(async (tx) => {
    const category = await tx.category.create({
      data: {
        name: input.name,
        slug,
        description: input.description || null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'CATEGORY_CREATED',
        entityType: 'Category',
        entityId: category.id,
        metadata: { name: category.name, slug: category.slug },
      },
    });

    return category;
  });
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
  actorId: string,
) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  const nextSlug =
    input.slug !== undefined
      ? input.slug
      : input.name !== undefined
        ? toSlug(input.name)
        : undefined;

  if (input.name !== undefined || nextSlug !== undefined) {
    const conflict = await prisma.category.findFirst({
      where: {
        id: { not: id },
        OR: [
          ...(input.name ? [{ name: input.name }] : []),
          ...(nextSlug ? [{ slug: nextSlug }] : []),
        ],
      },
    });
    if (conflict) {
      throw new AppError('Another category already uses this name or slug', 409, 'CATEGORY_EXISTS');
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.category.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
        ...(input.description !== undefined ? { description: input.description || null } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'CATEGORY_UPDATED',
        entityType: 'Category',
        entityId: id,
        metadata: { name: updated.name, slug: updated.slug },
      },
    });

    return updated;
  });
}

export async function deleteCategory(id: string, actorId: string) {
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { books: true } } },
  });
  if (!existing) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }
  if (existing._count.books > 0) {
    throw new AppError(
      'Cannot delete a category that still has books assigned',
      400,
      'CATEGORY_IN_USE',
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.category.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId,
        action: 'CATEGORY_DELETED',
        entityType: 'Category',
        entityId: id,
        metadata: { name: existing.name },
      },
    });
  });
}