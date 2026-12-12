import { z } from 'zod';

export const listCatalogBooksQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  categoryId: z.string().uuid().optional(),
  categorySlug: z.string().trim().max(120).optional(),
  availableOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
  featuredOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

export type ListCatalogBooksQuery = z.infer<typeof listCatalogBooksQuerySchema>;