import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { prisma } from '../config/prisma.js';

const app = createApp();

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Staff Inventory & Member Management', () => {
  it('blocks MEMBER from creating books or listing members', async () => {
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ email: 'member1@libracore.local', password: 'Password123!' })
      .expect(200);

    const booksRes = await agent.get('/api/books');
    expect(booksRes.status).toBe(403);

    const membersRes = await agent.get('/api/members');
    expect(membersRes.status).toBe(403);
  });

  it('allows LIBRARIAN to create an author, book, physical copy, and archive the book', async () => {
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ email: 'librarian@libracore.local', password: 'Password123!' })
      .expect(200);

    const categoriesRes = await agent.get('/api/categories').expect(200);
    const categoryId = categoriesRes.body.data.categories[0].id as string;

    const authorRes = await agent
      .post('/api/authors')
      .send({ name: `Test Author ${Date.now()}`, bio: 'Integration test author' })
      .expect(201);
    const authorId = authorRes.body.data.author.id as string;

    const uniqueIsbn = `978${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const bookRes = await agent
      .post('/api/books')
      .send({
        title: 'Domain-Driven Design in Practice',
        isbn: uniqueIsbn,
        categoryId,
        authorIds: [authorId],
        language: 'English',
        publishedYear: 2024,
      })
      .expect(201);
    const bookId = bookRes.body.data.book.id as string;

    // Duplicate ISBN must fail with 409
    await agent
      .post('/api/books')
      .send({
        title: 'Duplicate ISBN Book',
        isbn: uniqueIsbn,
        categoryId,
        authorIds: [authorId],
      })
      .expect(409);

    const copyCode = `LIB-${Math.floor(1000 + Math.random() * 9000)}`;
    const copyRes = await agent
      .post('/api/copies')
      .send({
        bookId,
        copyCode,
        status: 'AVAILABLE',
        conditionNotes: 'New hardcover',
      })
      .expect(201);
    const copyId = copyRes.body.data.copy.id as string;

    // Archive book
    await agent.delete(`/api/books/${bookId}`).expect(200);

    // Cleanup test rows
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: [authorId, bookId, copyId] } },
    });
    await prisma.bookCopy.delete({ where: { id: copyId } });
    await prisma.bookAuthor.deleteMany({ where: { bookId } });
    await prisma.book.delete({ where: { id: bookId } });
    await prisma.author.delete({ where: { id: authorId } });
  });
});