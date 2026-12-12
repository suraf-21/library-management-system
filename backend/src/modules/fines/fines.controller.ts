import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import {
  assessLoanFineSchema,
  listFinesQuerySchema,
  payFineSchema,
  waiveFineSchema,
} from './fines.schemas.js';
import {
  assessFineForLoan,
  listFines,
  recordFinePayment,
  waiveFine,
} from './fines.service.js';

function getParamId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) throw new AppError('Fine ID is required', 400, 'MISSING_ID');
  return value;
}

export async function listFinesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const query = listFinesQuerySchema.parse(req.query);
    const result = await listFines(query, req.user);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function assessFineController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const parsed = assessLoanFineSchema.parse(req.body);
    const fine = await assessFineForLoan(parsed, req.user.userId);
    res.status(201).json({ success: true, data: { fine } });
  } catch (error) {
    next(error);
  }
}

export async function payFineController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const parsed = payFineSchema.parse(req.body);
    const fine = await recordFinePayment(id, parsed, req.user.userId);
    res.status(200).json({ success: true, data: { fine } });
  } catch (error) {
    next(error);
  }
}

export async function waiveFineController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const parsed = waiveFineSchema.parse(req.body);
    const fine = await waiveFine(id, parsed, req.user.userId);
    res.status(200).json({ success: true, data: { fine } });
  } catch (error) {
    next(error);
  }
}