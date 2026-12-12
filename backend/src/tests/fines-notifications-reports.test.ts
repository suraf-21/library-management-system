import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { prisma } from '../config/prisma.js';

const app = createApp();

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Fines, Notifications & Reports', () => {
  it('supports fine assessment, payment, notification dispatch & read, and report summary', async () => {
    const librarianAgent = request.agent(app);
    await librarianAgent
      .post('/api/auth/login')
      .send({ email: 'librarian@libracore.local', password: 'Password123!' })
      .expect(200);

    const membersRes = await librarianAgent.get('/api/members?q=member1@libracore.local').expect(200);
    const member = membersRes.body.data.items[0];
    const memberId = member.id as string;
    const recipientUserId = member.user.id as string;

    const booksRes = await librarianAgent.get('/api/books?limit=1').expect(200);
    const bookId = booksRes.body.data.items[0].id as string;

    const copyCode = `LIB-FINE-${Math.floor(1000 + Math.random() * 9000)}`;
    const copyRes = await librarianAgent
      .post('/api/copies')
      .send({ bookId, copyCode, status: 'AVAILABLE' })
      .expect(201);
    const copyId = copyRes.body.data.copy.id as string;

    const checkoutRes = await librarianAgent
      .post('/api/loans/checkout')
      .send({ memberId, copyCode })
      .expect(201);
    const loanId = checkoutRes.body.data.loan.id as string;

    // 1. Assess fine & pay in full
    const assessRes = await librarianAgent
      .post('/api/fines/assess')
      .send({ loanId, dailyRate: 2.0, reason: 'Test overdue fine' })
      .expect(201);
    const fineId = assessRes.body.data.fine.id as string;
    const fineAmount = Number(assessRes.body.data.fine.amount);
    expect(fineAmount).toBeGreaterThan(0);

    const payRes = await librarianAgent
      .post(`/api/fines/${fineId}/pay`)
      .send({ amount: fineAmount, paymentMethod: 'CASH' })
      .expect(200);
    expect(payRes.body.data.fine.status).toBe('PAID');

    // 2. Dispatch notification & mark read
    const notifRes = await librarianAgent
      .post('/api/notifications/send')
      .send({
        recipientUserId,
        channel: 'IN_APP',
        subject: 'Due Date Reminder',
        message: 'Your library loan reminder.',
      })
      .expect(201);
    const notifId = notifRes.body.data.notification.id as string;
    expect(notifRes.body.data.notification.status).toBe('SENT');

    const readRes = await librarianAgent.post(`/api/notifications/${notifId}/read`).expect(200);
    expect(readRes.body.data.notification.status).toBe('READ');

    // 3. Reports summary
    const reportRes = await librarianAgent.get('/api/reports/summary').expect(200);
    expect(reportRes.body.data.report.kpis).toBeDefined();

    // Cleanup
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: [fineId, notifId, loanId, copyId] } },
    });
    await prisma.notification.deleteMany({ where: { id: notifId } });
    await prisma.fine.deleteMany({ where: { id: fineId } });
    await prisma.loan.deleteMany({ where: { id: loanId } });
    await prisma.bookCopy.deleteMany({ where: { id: copyId } });
  });
});