import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  createCategoryController,
  deleteCategoryController,
  listCategoriesController,
  updateCategoryController,
} from './categories.controller.js';

export const categoriesRouter = Router();

categoriesRouter.use(requireAuth, requireRole(UserRole.ADMIN, UserRole.LIBRARIAN));
categoriesRouter.get('/', listCategoriesController);
categoriesRouter.post('/', createCategoryController);
categoriesRouter.patch('/:id', updateCategoryController);
categoriesRouter.delete('/:id', deleteCategoryController);