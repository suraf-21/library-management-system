import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import {
  createBookSchema,
  listAdminBooksQuerySchema,
  updateBookSchema,
} from './books.schemas.js';
import {
  archiveBook,
  attachBookCover,
  createBook,
  getAdminBookById,
  listAdminBooks,
  updateBook,
} from './books.service.js';

function getParamId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) {
    throw new AppError('Book ID parameter is required', 400, 'MISSING_ID');
  }
  return value;
}

export async function listBooksController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = listAdminBooksQuerySchema.parse(req.query);
    const result = await listAdminBooks(query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getBookController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = getParamId(req.params.id);
    const book = await getAdminBookById(id);
    res.status(200).json({ success: true, data: { book } });
  } catch (error) {
    next(error);
  }
}

export async function createBookController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    }
    const parsed = createBookSchema.parse(req.body);
    const book = await createBook(parsed, req.user.userId);
    res.status(201).json({ success: true, data: { book } });
  } catch (error) {
    next(error);
  }
}

export async function updateBookController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    }
    const id = getParamId(req.params.id);
    const parsed = updateBookSchema.parse(req.body);
    const book = await updateBook(id, parsed, req.user.userId);
    res.status(200).json({ success: true, data: { book } });
  } catch (error) {
    next(error);
  }
}

export async function archiveBookController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    }
    const id = getParamId(req.params.id);
    const book = await archiveBook(id, req.user.userId);
    res.status(200).json({ success: true, data: { book } });
  } catch (error) {
    next(error);
  }
}

export async function uploadBookCoverController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    }
    const id = getParamId(req.params.id);
    if (!req.file) {
      throw new AppError('Cover image file is required', 400, 'FILE_REQUIRED');
    }
    const coverImageUrl = `/uploads/covers/${req.file.filename}`;
    const book = await attachBookCover(id, coverImageUrl, req.user.userId);
    res.status(200).json({ success: true, data: { book, coverImageUrl } });
  } catch (error) {
    next(error);
  }
}