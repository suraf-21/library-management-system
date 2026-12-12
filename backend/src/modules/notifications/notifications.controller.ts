import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import {
  listNotificationsQuerySchema,
  sendNotificationSchema,
} from './notifications.schemas.js';
import {
  dispatchNotification,
  listNotifications,
  markNotificationRead,
} from './notifications.service.js';

function getParamId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) throw new AppError('Notification ID is required', 400, 'MISSING_ID');
  return value;
}

export async function listNotificationsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const query = listNotificationsQuerySchema.parse(req.query);
    const notifications = await listNotifications(query, req.user);
    res.status(200).json({ success: true, data: { notifications } });
  } catch (error) {
    next(error);
  }
}

export async function sendNotificationController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const parsed = sendNotificationSchema.parse(req.body);
    const notification = await dispatchNotification(parsed, req.user.userId);
    res.status(201).json({ success: true, data: { notification } });
  } catch (error) {
    next(error);
  }
}

export async function markNotificationReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const notification = await markNotificationRead(id, req.user);
    res.status(200).json({ success: true, data: { notification } });
  } catch (error) {
    next(error);
  }
}