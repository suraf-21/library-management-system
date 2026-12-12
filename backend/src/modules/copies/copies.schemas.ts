import { z } from 'zod';
import { CopyStatus } from '@prisma/client';

export const listCopiesQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  bookId: z.string().uuid().optional(),
  status: z.nativeEnum(CopyStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

export const createCopySchema = z.object({
  bookId: z.string().uuid('Valid bookId is required'),
  copyCode: z
    .string()
    .trim()
    .min(2, 'Copy code is required (e.g., LIB-010)')
    .max(40)
    .toUpperCase(),
  status: z.enum([CopyStatus.AVAILABLE, CopyStatus.DAMAGED, CopyStatus.MAINTENANCE]).default(CopyStatus.AVAILABLE),
  conditionNotes: z.string().trim().max(255).optional(),
});

export const updateCopySchema = z.object({
  copyCode: z.string().trim().min(2).max(40).toUpperCase().optional(),
  status: z.nativeEnum(CopyStatus).optional(),
  conditionNotes: z.string().trim().max(255).optional(),
});

export type ListCopiesQuery = z.infer<typeof listCopiesQuerySchema>;
export type CreateCopyInput = z.infer<typeof createCopySchema>;
export type UpdateCopyInput = z.infer<typeof updateCopySchema>;