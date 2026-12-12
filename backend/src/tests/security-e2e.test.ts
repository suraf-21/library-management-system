import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { prisma } from '../config/prisma.js';

const app = createApp();

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Security, RBAC & End-to-End Verification', () => {
  it('blocks unauthenticated access, enforces member RBAC on staff routes, and returns 404 on unknown routes', async () => {
    await request(app).get('/api/loans').expect(401);
    await request(app).get('/api/reports/summary').expect(401);
    await request(app).get('/api/nonexistent-route-check').expect(404);

    const memberAgent = request.agent(app);
    await memberAgent
      .post('/api/auth/login')
      .send({ email: 'member1@libracore.local', password: 'Password123!' })
      .expect(200);

    await memberAgent.get('/api/reports/summary').expect(403);
    await memberAgent
      .post('/api/loans/checkout')
      .send({ memberId: '00000000-0000-0000-0000-000000000000', copyCode: 'LIB-001' })
      .expect(403);
    await memberAgent
      .post('/api/fines/assess')
      .send({ loanId: '00000000-0000-0000-0000-000000000000' })
      .expect(403);
  });
});