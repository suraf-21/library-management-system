import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { MembershipStatus, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/AppError.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

const BCRYPT_ROUNDS = 10;

export function signAuthToken(userId: string, role: UserRole): string {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

async function generateNextMemberCode(tx: Omit<typeof prisma, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>): Promise<string> {
  const count = await tx.member.count();
  let candidateNum = 2000 + count + 1;
  while (true) {
    const code = `MEM-${candidateNum}`;
    const existing = await tx.member.findUnique({ where: { memberCode: code } });
    if (!existing) {
      return code;
    }
    candidateNum += 1;
  }
}

export async function registerMember(input: RegisterInput) {
  const normalizedEmail = input.email.toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const created = await prisma.$transaction(async (tx) => {
    const memberCode = await generateNextMemberCode(tx);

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
          },
        },
      },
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

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: 'USER_REGISTERED',
        entityType: 'User',
        entityId: user.id,
        metadata: { email: user.email, role: user.role },
      },
    });

    return user;
  });

  const token = signAuthToken(created.id, created.role);
  return { user: created, token };
}

export async function loginUser(input: LoginInput) {
  const normalizedEmail = input.email.toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: {
      member: {
        select: {
          id: true,
          memberCode: true,
          membershipStatus: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError('This account has been deactivated', 403, 'ACCOUNT_DISABLED');
  }

  const token = signAuthToken(user.id, user.role);

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      member: user.member,
    },
  };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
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
          phone: true,
          address: true,
          membershipStatus: true,
          maxActiveLoans: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  return user;
}