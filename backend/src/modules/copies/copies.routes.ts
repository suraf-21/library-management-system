import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  createCopyController,
  listCopiesController,
  updateCopyController,
} from './copies.controller.js';

export const copiesRouter = Router();

copiesRouter.use(requireAuth, requireRole(UserRole.ADMIN, UserRole.LIBRARIAN));
copiesRouter.get('/', listCopiesController);
copiesRouter.post('/', createCopyController);
copiesRouter.patch('/:id', updateCopyController);