import { z } from 'zod';
import { MembershipStatus } from '@prisma/client';

export const listMembersQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.nativeEnum(MembershipStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

export const createMemberSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(150),
  email: z.string().trim().email('Valid email is required').max(255),
  password: z
    .string()
    .min(8, 'Temporary password must be at least 8 characters')
    .max(128)
    .default('Welcome123!'),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(255).optional(),
  maxActiveLoans: z.coerce.number().int().min(1).max(30).optional(),
});

export const updateMemberSchema = z.object({
  fullName: z.string().trim().min(2).max(150).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(255).optional(),
  membershipStatus: z.nativeEnum(MembershipStatus).optional(),
  maxActiveLoans: z.number().int().min(1).max(30).nullable().optional(),
});

export type ListMembersQuery = z.infer<typeof listMembersQuerySchema>;
export type CreateMemberInput = z.infer<typeof createMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;