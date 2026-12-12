import { z } from 'zod';
import { UserRole } from '@prisma/client';

export const updateUserAccessSchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateUserAccessInput = z.infer<typeof updateUserAccessSchema>;