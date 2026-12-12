import type { Request, Response, NextFunction } from 'express';
import { getReportsSummary } from './reports.service.js';

export async function getReportsSummaryController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const summary = await getReportsSummary();
    res.status(200).json({ success: true, data: { report: summary } });
  } catch (error) {
    next(error);
  }
}