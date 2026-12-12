import { z } from 'zod';
import { FineStatus } from '@prisma/client';

export const listFinesQuerySchema = z.object({
  status: z.nativeEnum(FineStatus).optional(),
  memberId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const assessLoanFineSchema = z.object({
  loanId: z.string().uuid('Valid loanId is required'),
  dailyRate: z.coerce.number().min(0.1).max(100).default(1.0),
  reason: z.string().trim().max(255).optional(),
});

export const payFineSchema = z.object({
  amount: z.coerce.number().positive('Payment amount must be greater than 0'),
  paymentMethod: z.enum(['CASH', 'CARD', 'TRANSFER', 'WAIVER_ADJUSTMENT']).default('CASH'),
  notes: z.string().trim().max(255).optional(),
});

export const waiveFineSchema = z.object({
  reason: z.string().trim().min(3, 'Waiver reason is required').max(255),
});

export type ListFinesQuery = z.infer<typeof listFinesQuerySchema>;
export type AssessLoanFineInput = z.infer<typeof assessLoanFineSchema>;
export type PayFineInput = z.infer<typeof payFineSchema>;
export type WaiveFineInput = z.infer<typeof waiveFineSchema>;