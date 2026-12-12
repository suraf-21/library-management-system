import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  checkoutLoanController,
  listLoansController,
  renewLoanController,
  returnLoanController,
  selfCheckoutLoanController,
} from './loans.controller.js';

export const loansRouter = Router();

loansRouter.use(requireAuth);
loansRouter.get('/', listLoansController);
loansRouter.post('/checkout', requireRole(UserRole.ADMIN, UserRole.LIBRARIAN), checkoutLoanController);
loansRouter.post('/self-checkout', selfCheckoutLoanController);
loansRouter.post('/:id/renew', renewLoanController);
loansRouter.post('/:id/return', requireRole(UserRole.ADMIN, UserRole.LIBRARIAN), returnLoanController);