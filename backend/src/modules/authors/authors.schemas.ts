import { z } from 'zod';

export const listAuthorsQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
});

export const createAuthorSchema = z.object({
  name: z.string().trim().min(2, 'Author name is required').max(150),
  bio: z.string().trim().max(2000).optional(),
});

export const updateAuthorSchema = createAuthorSchema.partial();

export type CreateAuthorInput = z.infer<typeof createAuthorSchema>;
export type UpdateAuthorInput = z.infer<typeof updateAuthorSchema>;