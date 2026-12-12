import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import { createReservationSchema, listReservationsQuerySchema } from './reservations.schemas.js';
import {
  cancelReservation,
  createReservation,
  listReservations,
} from './reservations.service.js';

function getParamId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) throw new AppError('Reservation ID is required', 400, 'MISSING_ID');
  return value;
}

export async function listReservationsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const query = listReservationsQuerySchema.parse(req.query);
    const reservations = await listReservations(query, req.user);
    res.status(200).json({ success: true, data: { reservations } });
  } catch (error) {
    next(error);
  }
}

export async function createReservationController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const parsed = createReservationSchema.parse(req.body);
    const reservation = await createReservation(parsed, req.user);
    res.status(201).json({ success: true, data: { reservation } });
  } catch (error) {
    next(error);
  }
}

export async function cancelReservationController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const reservation = await cancelReservation(id, req.user);
    res.status(200).json({ success: true, data: { reservation } });
  } catch (error) {
    next(error);
  }
}