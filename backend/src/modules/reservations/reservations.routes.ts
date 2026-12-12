import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import {
  cancelReservationController,
  createReservationController,
  listReservationsController,
} from './reservations.controller.js';

export const reservationsRouter = Router();

reservationsRouter.use(requireAuth);
reservationsRouter.get('/', listReservationsController);
reservationsRouter.post('/', createReservationController);
reservationsRouter.post('/:id/cancel', cancelReservationController);