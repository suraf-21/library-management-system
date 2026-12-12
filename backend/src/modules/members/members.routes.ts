import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  createMemberController,
  getMemberController,
  listMembersController,
  updateMemberController,
} from './members.controller.js';

export const membersRouter = Router();

membersRouter.use(requireAuth, requireRole(UserRole.ADMIN, UserRole.LIBRARIAN));
membersRouter.get('/', listMembersController);
membersRouter.get('/:id', getMemberController);
membersRouter.post('/', createMemberController);
membersRouter.patch('/:id', updateMemberController);