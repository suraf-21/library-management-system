import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../shared/AppError.js';
import {
  createMemberSchema,
  listMembersQuerySchema,
  updateMemberSchema,
} from './members.schemas.js';
import {
  createMemberByStaff,
  getMemberById,
  listMembers,
  updateMember,
} from './members.service.js';

function getParamId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) throw new AppError('ID parameter is required', 400, 'MISSING_ID');
  return value;
}

export async function listMembersController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = listMembersQuerySchema.parse(req.query);
    const result = await listMembers(query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = getParamId(req.params.id);
    const member = await getMemberById(id);
    res.status(200).json({ success: true, data: { member } });
  } catch (error) {
    next(error);
  }
}

export async function createMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const parsed = createMemberSchema.parse(req.body);
    const member = await createMemberByStaff(parsed, req.user.userId);
    res.status(201).json({ success: true, data: { member } });
  } catch (error) {
    next(error);
  }
}

export async function updateMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const parsed = updateMemberSchema.parse(req.body);
    const member = await updateMember(id, parsed, req.user.userId);
    res.status(200).json({ success: true, data: { member } });
  } catch (error) {
    next(error);
  }
}