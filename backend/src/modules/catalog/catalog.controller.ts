import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import { listCatalogBooksQuerySchema } from './catalog.schemas.js';
import {
  getCatalogBookById,
  getPublicLibraryStats,
  listCatalogBooks,
  listCatalogCategories,
} from './catalog.service.js';

export async function listCatalogBooksController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = listCatalogBooksQuerySchema.parse(req.query);
    const result = await listCatalogBooks(parsed);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCatalogBookController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawId = req.params.id;
    const bookId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!bookId) {
      throw new AppError('Book ID is required', 400, 'INVALID_BOOK_ID');
    }

    const book = await getCatalogBookById(bookId);
    res.status(200).json({
      success: true,
      data: { book },
    });
  } catch (error) {
    next(error);
  }
}

export async function listCatalogCategoriesController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const categories = await listCatalogCategories();
    res.status(200).json({
      success: true,
      data: { categories },
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublicStatsController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const stats = await getPublicLibraryStats();
    res.status(200).json({
      success: true,
      data: { stats },
    });
  } catch (error) {
    next(error);
  }
}