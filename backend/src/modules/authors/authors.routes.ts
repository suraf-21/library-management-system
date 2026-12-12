import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  createAuthorController,
  deleteAuthorController,
  listAuthorsController,
  updateAuthorController,
} from './authors.controller.js';

export const authorsRouter = Router();

authorsRouter.use(requireAuth, requireRole(UserRole.ADMIN, UserRole.LIBRARIAN));
authorsRouter.get('/', listAuthorsController);
authorsRouter.post('/', createAuthorController);
authorsRouter.patch('/:id', updateAuthorController);
authorsRouter.delete('/:id', deleteAuthorController);