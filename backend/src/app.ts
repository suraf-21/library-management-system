import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { catalogRouter } from './modules/catalog/catalog.routes.js';
import { categoriesRouter } from './modules/categories/categories.routes.js';
import { authorsRouter } from './modules/authors/authors.routes.js';
import { booksRouter } from './modules/books/books.routes.js';
import { copiesRouter } from './modules/copies/copies.routes.js';
import { membersRouter } from './modules/members/members.routes.js';
import { loansRouter } from './modules/loans/loans.routes.js';
import { reservationsRouter } from './modules/reservations/reservations.routes.js';
import { finesRouter } from './modules/fines/fines.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { reportsRouter } from './modules/reports/reports.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.get('/api/health', async (_req, res, next) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      const [booksCount, copiesCount, membersCount] = await Promise.all([
        prisma.book.count({ where: { isArchived: false } }),
        prisma.bookCopy.count(),
        prisma.member.count(),
      ]);

      res.status(200).json({
        success: true,
        data: {
          service: 'libracore-backend',
          status: 'healthy',
          database: 'connected',
          timestamp: new Date().toISOString(),
          seedSummary: {
            books: booksCount,
            copies: copiesCount,
            members: membersCount,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/catalog', catalogRouter);
  app.use('/api/categories', categoriesRouter);
  app.use('/api/authors', authorsRouter);
  app.use('/api/books', booksRouter);
  app.use('/api/copies', copiesRouter);
  app.use('/api/members', membersRouter);
  app.use('/api/loans', loansRouter);
  app.use('/api/reservations', reservationsRouter);
  app.use('/api/fines', finesRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/reports', reportsRouter);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Requested endpoint does not exist',
      },
    });
  });

  app.use(errorHandler);

  return app;
}