import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import {
  createAuthorSchema,
  listAuthorsQuerySchema,
  updateAuthorSchema,
} from './authors.schemas.js';
import { createAuthor, deleteAuthor, listAuthors, updateAuthor } from './authors.service.js';

function getParamId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) throw new AppError('ID parameter is required', 400, 'MISSING_ID');
  return value;
}

export async function listAuthorsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = listAuthorsQuerySchema.parse(req.query);
    const authors = await listAuthors(query.q);
    res.status(200).json({ success: true, data: { authors } });
  } catch (error) {
    next(error);
  }
}

export async function createAuthorController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const parsed = createAuthorSchema.parse(req.body);
    const author = await createAuthor(parsed, req.user.userId);
    res.status(201).json({ success: true, data: { author } });
  } catch (error) {
    next(error);
  }
}

export async function updateAuthorController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const parsed = updateAuthorSchema.parse(req.body);
    const author = await updateAuthor(id, parsed, req.user.userId);
    res.status(200).json({ success: true, data: { author } });
  } catch (error) {
    next(error);
  }
}

export async function deleteAuthorController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    await deleteAuthor(id, req.user.userId);
    res.status(200).json({ success: true, data: { message: 'Author deleted' } });
  } catch (error) {
    next(error);
  }
}