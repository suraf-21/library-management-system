import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import type { UpdateUserAccessInput } from './users.schemas.js';

export async function listUsers() {
  return prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      isActive: true,
      createdAt: true,
      member: {
        select: {
          id: true,
          memberCode: true,
          membershipStatus: true,
        },
      },
    },
  });
}

export async function updateUserAccess(
  targetUserId: string,
  actorUserId: string,
  input: UpdateUserAccessInput,
) {
  if (input.role === undefined && input.isActive === undefined) {
    throw new AppError('Provide role or isActive to update', 400, 'EMPTY_UPDATE');
  }

  if (targetUserId === actorUserId && input.isActive === false) {
    throw new AppError('Administrators cannot deactivate their own account', 400, 'SELF_DEACTIVATE');
  }

  const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!existing) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: targetUserId },
      data: {
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actorUserId,
        action: 'USER_ACCESS_UPDATED',
        entityType: 'User',
        entityId: targetUserId,
        metadata: {
          previousRole: existing.role,
          newRole: updated.role,
          previousActive: existing.isActive,
          newActive: updated.isActive,
        },
      },
    });

    return updated;
  });
}