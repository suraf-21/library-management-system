import { Router } from 'express';
import {
  getCatalogBookController,
  getPublicStatsController,
  listCatalogBooksController,
  listCatalogCategoriesController,
} from './catalog.controller.js';

export const catalogRouter = Router();

catalogRouter.get('/books', listCatalogBooksController);
catalogRouter.get('/books/:id', getCatalogBookController);
catalogRouter.get('/categories', listCatalogCategoriesController);
catalogRouter.get('/stats', getPublicStatsController);