import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import { updateUserAccessSchema } from './users.schemas.js';
import { listUsers, updateUserAccess } from './users.service.js';

export async function listUsersController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const users = await listUsers();
    res.status(200).json({
      success: true,
      data: { users },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateUserAccessController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    }

    const rawId = req.params.id;
    const targetUserId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!targetUserId) {
      throw new AppError('User ID is required', 400, 'INVALID_USER_ID');
    }

    const parsed = updateUserAccessSchema.parse(req.body);
    const user = await updateUserAccess(targetUserId, req.user.userId, parsed);

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}