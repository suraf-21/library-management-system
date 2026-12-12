import { z } from 'zod';

const optionalIsbnSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => {
    if (!val) return null;
    return val.replace(/[-\s]/g, '');
  })
  .refine(
    (val) => val === null || /^(?:\d{9}[\dXx]|\d{13})$/.test(val),
    'ISBN must be a valid 10-digit or 13-digit ISBN',
  );

export const listAdminBooksQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  categoryId: z.string().uuid().optional(),
  includeArchived: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const createBookSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(255),
  subtitle: z.string().trim().max(255).optional(),
  isbn: optionalIsbnSchema,
  description: z.string().trim().max(4000).optional(),
  publisher: z.string().trim().max(150).optional(),
  publishedYear: z.coerce.number().int().min(1000).max(2100).optional(),
  language: z.string().trim().min(2).max(50).default('English'),
  pageCount: z.coerce.number().int().positive().optional(),
  coverImageUrl: z.string().trim().max(500).optional(),
  isFeatured: z.boolean().default(false),
  categoryId: z.string().uuid('Valid categoryId is required'),
  authorIds: z.array(z.string().uuid()).min(1, 'Select at least one author'),
});

export const updateBookSchema = createBookSchema.partial().extend({
  isArchived: z.boolean().optional(),
});

export type ListAdminBooksQuery = z.infer<typeof listAdminBooksQuerySchema>;
export type CreateBookInput = z.infer<typeof createBookSchema>;
export type UpdateBookInput = z.infer<typeof updateBookSchema>;