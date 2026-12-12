import { z } from 'zod';
import { ReservationStatus } from '@prisma/client';

export const listReservationsQuerySchema = z.object({
  status: z.nativeEnum(ReservationStatus).optional(),
  bookId: z.string().uuid().optional(),
  memberId: z.string().uuid().optional(),
});

export const createReservationSchema = z.object({
  bookId: z.string().uuid('Valid bookId is required'),
  memberId: z.string().uuid().optional(),
});

export type ListReservationsQuery = z.infer<typeof listReservationsQuerySchema>;
export type CreateReservationInput = z.infer<typeof createReservationSchema>;