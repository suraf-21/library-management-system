import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  listNotificationsController,
  markNotificationReadController,
  sendNotificationController,
} from './notifications.controller.js';

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);
notificationsRouter.get('/', listNotificationsController);
notificationsRouter.post('/send', requireRole(UserRole.ADMIN, UserRole.LIBRARIAN), sendNotificationController);
notificationsRouter.post('/:id/read', markNotificationReadController);