import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { prisma } from '../config/prisma.js';

const app = createApp();

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Public Catalog Endpoints', () => {
  it('lists seeded books with derived copy availability counts', async () => {
    const res = await request(app).get('/api/catalog/books');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);

    const cleanCode = res.body.data.items.find((b: { title: string }) => b.title === 'Clean Code');
    expect(cleanCode).toBeDefined();
    expect(cleanCode.availability.totalCopies).toBe(4);
    expect(cleanCode.availability.availableCopies).toBe(2);
    expect(cleanCode.availability.borrowedCopies).toBe(1);
  });

  it('filters books by search query and returns 404 for unknown book ID', async () => {
    const searchRes = await request(app).get('/api/catalog/books?q=Designing');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.items.length).toBe(1);
    expect(searchRes.body.data.items[0].title).toContain('Designing Data-Intensive');

    const missingRes = await request(app).get('/api/catalog/books/00000000-0000-0000-0000-000000000000');
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.success).toBe(false);
  });

  it('returns categories and public library statistics', async () => {
    const [catRes, statsRes] = await Promise.all([
      request(app).get('/api/catalog/categories'),
      request(app).get('/api/catalog/stats'),
    ]);

    expect(catRes.status).toBe(200);
    expect(catRes.body.data.categories.length).toBeGreaterThanOrEqual(3);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.stats.totalTitles).toBeGreaterThanOrEqual(4);
    expect(statsRes.body.data.stats.totalCopies).toBeGreaterThanOrEqual(9);
  });
});