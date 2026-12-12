import bcrypt from 'bcrypt';
import { FineStatus, LoanStatus, MembershipStatus, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import type {
  CreateMemberInput,
  ListMembersQuery,
  UpdateMemberInput,
} from './members.schemas.js';

export async function listMembers(query: ListMembersQuery) {
  const where: Prisma.MemberWhereInput = {};

  if (query.status) {
    where.membershipStatus = query.status;
  }

  if (query.q && query.q.length > 0) {
    where.OR = [
      { memberCode: { contains: query.q, mode: 'insensitive' } },
      { phone: { contains: query.q, mode: 'insensitive' } },
      { user: { fullName: { contains: query.q, mode: 'insensitive' } } },
      { user: { email: { contains: query.q, mode: 'insensitive' } } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [totalItems, members] = await Promise.all([
    prisma.member.count({ where }),
    prisma.member.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            isActive: true,
          },
        },
        loans: {
          where: { status: LoanStatus.ACTIVE },
          select: { id: true, dueDate: true },
        },
        fines: {
          where: { status: { in: [FineStatus.UNPAID, FineStatus.PARTIALLY_PAID] } },
          select: { amountDue: true, amountPaid: true },
        },
      },
    }),
  ]);

  const items = members.map((m) => {
    const outstandingFineBalance = m.fines.reduce(
      (sum, f) => sum + (Number(f.amountDue) - Number(f.amountPaid)),
      0,
    );

    return {
      id: m.id,
      userId: m.userId,
      memberCode: m.memberCode,
      phone: m.phone,
      address: m.address,
      membershipStatus: m.membershipStatus,
      maxActiveLoans: m.maxActiveLoans,
      joinedAt: m.joinedAt,
      user: m.user,
      activeLoansCount: m.loans.length,
      outstandingFineBalance: Number(outstandingFineBalance.toFixed(2)),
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

export async function getMemberById(id: string) {
  const member = await prisma.member.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          createdAt: true,
        },
      },
      loans: {
        orderBy: { borrowedAt: 'desc' },
        take: 25,
        include: {
          bookCopy: {
            select: {
              id: true,
              copyCode: true,
              book: { select: { id: true, title: true } },
            },
          },
        },
      },
      fines: {
        orderBy: { assessedAt: 'desc' },
        include: { payments: true },
      },
    },
  });

  if (!member) {
    throw new AppError('Member not found', 404, 'MEMBER_NOT_FOUND');
  }

  return member;
}

export async function createMemberByStaff(input: CreateMemberInput, actorId: string) {
  const normalizedEmail = input.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existingUser) {
    throw new AppError('A user account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  return prisma.$transaction(async (tx) => {
    const count = await tx.member.count();
    let candidate = 3000 + count + 1;
    let memberCode = `MEM-${candidate}`;
    while (await tx.member.findUnique({ where: { memberCode } })) {
      candidate += 1;
      memberCode = `MEM-${candidate}`;
    }

    const user = await tx.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: input.fullName,
        role: UserRole.MEMBER,
        isActive: true,
        member: {
          create: {
            memberCode,
            phone: input.phone || null,
            address: input.address || null,
            membershipStatus: MembershipStatus.ACTIVE,
            maxActiveLoans: input.maxActiveLoans ?? null,
          },
        },
      },
      include: {
        member: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'MEMBER_REGISTERED_BY_STAFF',
        entityType: 'Member',
        entityId: user.member!.id,
        metadata: { memberCode, email: normalizedEmail },
      },
    });

    return {
      ...user.member!,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        isActive: user.isActive,
      },
    };
  });
}

export async function updateMember(id: string, input: UpdateMemberInput, actorId: string) {
  const existing = await prisma.member.findUnique({
    where: { id },
    include: { user: true },
  });

  if (!existing) {
    throw new AppError('Member not found', 404, 'MEMBER_NOT_FOUND');
  }

  return prisma.$transaction(async (tx) => {
    if (input.fullName !== undefined) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { fullName: input.fullName },
      });
    }

    const updated = await tx.member.update({
      where: { id },
      data: {
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
        ...(input.address !== undefined ? { address: input.address || null } : {}),
        ...(input.membershipStatus !== undefined
          ? { membershipStatus: input.membershipStatus }
          : {}),
        ...(input.maxActiveLoans !== undefined ? { maxActiveLoans: input.maxActiveLoans } : {}),
      },
      include: {
        user: {
          select: { id: true, email: true, fullName: true, isActive: true },
        },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'MEMBER_UPDATED',
        entityType: 'Member',
        entityId: id,
        metadata: {
          memberCode: updated.memberCode,
          membershipStatus: updated.membershipStatus,
        },
      },
    });

    return updated;
  });
}