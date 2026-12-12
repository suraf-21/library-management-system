import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import {
  createCopySchema,
  listCopiesQuerySchema,
  updateCopySchema,
} from './copies.schemas.js';
import { createBookCopy, listBookCopies, updateBookCopy } from './copies.service.js';

function getParamId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) throw new AppError('ID parameter is required', 400, 'MISSING_ID');
  return value;
}

export async function listCopiesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = listCopiesQuerySchema.parse(req.query);
    const result = await listBookCopies(query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function createCopyController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const parsed = createCopySchema.parse(req.body);
    const copy = await createBookCopy(parsed, req.user.userId);
    res.status(201).json({ success: true, data: { copy } });
  } catch (error) {
    next(error);
  }
}

export async function updateCopyController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const parsed = updateCopySchema.parse(req.body);
    const copy = await updateBookCopy(id, parsed, req.user.userId);
    res.status(200).json({ success: true, data: { copy } });
  } catch (error) {
    next(error);
  }
}