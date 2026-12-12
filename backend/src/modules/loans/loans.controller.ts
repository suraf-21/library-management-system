import type { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { AppError } from '../../shared/AppError.js';
import {
  checkoutLoanSchema,
  listLoansQuerySchema,
  returnLoanSchema,
  selfCheckoutSchema,
} from './loans.schemas.js';
import {
  checkoutLoan,
  listLoans,
  renewLoan,
  resolveMemberForUser,
  returnLoan,
} from './loans.service.js';

function getParamId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) throw new AppError('Loan ID is required', 400, 'MISSING_ID');
  return value;
}

export async function listLoansController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const query = listLoansQuerySchema.parse(req.query);
    const result = await listLoans(query, req.user);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function checkoutLoanController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const parsed = checkoutLoanSchema.parse(req.body);
    const loan = await checkoutLoan(parsed, req.user.userId);
    res.status(201).json({ success: true, data: { loan } });
  } catch (error) {
    next(error);
  }
}

export async function selfCheckoutLoanController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const parsed = selfCheckoutSchema.parse(req.body);
    const member =
      req.user.role === UserRole.MEMBER
        ? await resolveMemberForUser(req.user.userId)
        : await resolveMemberForUser(req.user.userId);
    const loan = await checkoutLoan({ memberId: member.id, copyCode: parsed.copyCode }, req.user.userId);
    res.status(201).json({ success: true, data: { loan } });
  } catch (error) {
    next(error);
  }
}

export async function renewLoanController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const loan = await renewLoan(id, req.user);
    res.status(200).json({ success: true, data: { loan } });
  } catch (error) {
    next(error);
  }
}

export async function returnLoanController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const id = getParamId(req.params.id);
    const parsed = returnLoanSchema.parse(req.body || {});
    const result = await returnLoan(id, parsed, req.user.userId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}