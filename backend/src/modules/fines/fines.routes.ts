import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  assessFineController,
  listFinesController,
  payFineController,
  waiveFineController,
} from './fines.controller.js';

export const finesRouter = Router();

finesRouter.use(requireAuth);
finesRouter.get('/', listFinesController);
finesRouter.post('/assess', requireRole(UserRole.ADMIN, UserRole.LIBRARIAN), assessFineController);
finesRouter.post('/:id/pay', requireRole(UserRole.ADMIN, UserRole.LIBRARIAN), payFineController);
finesRouter.post('/:id/waive', requireRole(UserRole.ADMIN, UserRole.LIBRARIAN), waiveFineController);