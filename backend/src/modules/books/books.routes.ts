import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { coverUpload } from '../../middleware/upload.js';
import {
  archiveBookController,
  createBookController,
  getBookController,
  listBooksController,
  updateBookController,
  uploadBookCoverController,
} from './books.controller.js';

export const booksRouter = Router();

booksRouter.use(requireAuth, requireRole(UserRole.ADMIN, UserRole.LIBRARIAN));
booksRouter.get('/', listBooksController);
booksRouter.get('/:id', getBookController);
booksRouter.post('/', createBookController);
booksRouter.patch('/:id', updateBookController);
booksRouter.delete('/:id', archiveBookController);
booksRouter.post('/:id/cover', coverUpload.single('cover'), uploadBookCoverController);