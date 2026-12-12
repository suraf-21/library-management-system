import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { prisma } from '../config/prisma.js';

const app = createApp();

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Borrowing, Renewing, Returning & Reservations', () => {
  it('supports checkout, renewal, return, and reservation creation + cancellation', async () => {
    const librarianAgent = request.agent(app);
    await librarianAgent
      .post('/api/auth/login')
      .send({ email: 'librarian@libracore.local', password: 'Password123!' })
      .expect(200);

    const memberAgent = request.agent(app);
    await memberAgent
      .post('/api/auth/login')
      .send({ email: 'member1@libracore.local', password: 'Password123!' })
      .expect(200);

    const membersRes = await librarianAgent.get('/api/members?q=member1@libracore.local').expect(200);
    const memberId = membersRes.body.data.items[0].id as string;

    const booksRes = await librarianAgent.get('/api/books?limit=1').expect(200);
    const bookId = booksRes.body.data.items[0].id as string;

    const testCopyCode = `LIB-TEST-${Math.floor(1000 + Math.random() * 9000)}`;
    const copyRes = await librarianAgent
      .post('/api/copies')
      .send({
        bookId,
        copyCode: testCopyCode,
        status: 'AVAILABLE',
        conditionNotes: 'Circulation test copy',
      })
      .expect(201);
    const copyId = copyRes.body.data.copy.id as string;

    // 1. Staff checkout
    const checkoutRes = await librarianAgent
      .post('/api/loans/checkout')
      .send({ memberId, copyCode: testCopyCode })
      .expect(201);
    const loanId = checkoutRes.body.data.loan.id as string;
    const initialDueDate = new Date(checkoutRes.body.data.loan.dueDate).getTime();

    // 2. Renew active loan
    const renewRes = await memberAgent.post(`/api/loans/${loanId}/renew`).expect(200);
    expect(renewRes.body.data.loan.renewalCount).toBe(1);
    const renewedDueDate = new Date(renewRes.body.data.loan.dueDate).getTime();
    expect(renewedDueDate).toBeGreaterThan(initialDueDate);

    // 3. Return loan
    const returnRes = await librarianAgent
      .post(`/api/loans/${loanId}/return`)
      .send({ conditionNotes: 'Returned cleanly' })
      .expect(200);
    expect(returnRes.body.data.loan.status).toBe('RETURNED');

    // 4. Create & cancel a reservation on another seeded book
    const catalogRes = await request(app).get('/api/catalog/books?limit=5').expect(200);
    const candidateBook =
      catalogRes.body.data.items.find((b: { id: string }) => b.id !== bookId) ??
      catalogRes.body.data.items[0];

    await prisma.reservation.deleteMany({
      where: { memberId, bookId: candidateBook.id },
    });

    const reserveRes = await memberAgent
      .post('/api/reservations')
      .send({ bookId: candidateBook.id })
      .expect(201);
    const reservationId = reserveRes.body.data.reservation.id as string;
    expect(reserveRes.body.data.reservation.status).toBe('PENDING');

    await memberAgent.post(`/api/reservations/${reservationId}/cancel`).expect(200);

    // Cleanup test records
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: [loanId, copyId, reservationId] } },
    });
    await prisma.reservation.deleteMany({ where: { id: reservationId } });
    await prisma.loan.deleteMany({ where: { id: loanId } });
    await prisma.bookCopy.deleteMany({ where: { id: copyId } });
  });
});