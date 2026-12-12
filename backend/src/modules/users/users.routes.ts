import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { listUsersController, updateUserAccessController } from './users.controller.js';

export const usersRouter = Router();

usersRouter.use(requireAuth, requireRole(UserRole.ADMIN));
usersRouter.get('/', listUsersController);
usersRouter.patch('/:id', updateUserAccessController);