import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import { createCategorySchema, updateCategorySchema } from './categories.schemas.js';
import {
  createCategory,
  deleteCategory,
  listCategoriesAdmin,
  updateCategory,
} from './categories.service.js';

function getParamId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) throw new AppError('ID parameter is required', 400, 'MISSING_ID');
  return value;
}

export async function listCategoriesController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const categories = await listCategoriesAdmin();
    res.status(200).json({ success: true, data: { categories } });
  } catch (error) {
    next(error);
  }
}

export async function createCategoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const parsed = createCategorySchema.parse(req.body);
    const category = await createCategory(parsed, req.user.userId);
    res.status(201).json({ success: true, data: { category } });
  } catch (error) {
    next(error);
  }
}

export async function updateCategoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const parsed = updateCategorySchema.parse(req.body);
    const category = await updateCategory(id, parsed, req.user.userId);
    res.status(200).json({ success: true, data: { category } });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    await deleteCategory(id, req.user.userId);
    res.status(200).json({ success: true, data: { message: 'Category deleted' } });
  } catch (error) {
    next(error);
  }
}