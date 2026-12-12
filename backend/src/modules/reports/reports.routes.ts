import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { getReportsSummaryController } from './reports.controller.js';

export const reportsRouter = Router();

reportsRouter.use(requireAuth, requireRole(UserRole.ADMIN, UserRole.LIBRARIAN));
reportsRouter.get('/summary', getReportsSummaryController);