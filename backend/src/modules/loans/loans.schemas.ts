import { z } from 'zod';
import { LoanStatus } from '@prisma/client';

export const listLoansQuerySchema = z.object({
  status: z.nativeEnum(LoanStatus).optional(),
  memberId: z.string().uuid().optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

export const checkoutLoanSchema = z.object({
  memberId: z.string().uuid('Valid memberId is required'),
  copyCode: z.string().trim().min(2, 'copyCode is required').max(40).toUpperCase(),
});

export const selfCheckoutSchema = z.object({
  copyCode: z.string().trim().min(2, 'copyCode is required').max(40).toUpperCase(),
});

export const returnLoanSchema = z.object({
  conditionNotes: z.string().trim().max(255).optional(),
  markDamaged: z.boolean().optional(),
});

export type ListLoansQuery = z.infer<typeof listLoansQuerySchema>;
export type CheckoutLoanInput = z.infer<typeof checkoutLoanSchema>;
export type ReturnLoanInput = z.infer<typeof returnLoanSchema>;