import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { prisma } from '../config/prisma.js';

const app = createApp();

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Authentication & RBAC', () => {
  it('rejects unauthenticated access to /api/auth/me with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('logs in seeded ADMIN, fetches /api/auth/me, and lists users', async () => {
    const agent = request.agent(app);

    const loginRes = await agent.post('/api/auth/login').send({
      email: 'admin@libracore.local',
      password: 'Password123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data.user.role).toBe('ADMIN');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('admin@libracore.local');

    const usersRes = await agent.get('/api/users');
    expect(usersRes.status).toBe(200);
    expect(Array.isArray(usersRes.body.data.users)).toBe(true);
  });

  it('blocks MEMBER from accessing ADMIN-only /api/users with 403', async () => {
    const agent = request.agent(app);

    await agent
      .post('/api/auth/login')
      .send({
        email: 'member1@libracore.local',
        password: 'Password123!',
      })
      .expect(200);

    const forbiddenRes = await agent.get('/api/users');
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body.success).toBe(false);
  });

  it('registers a new member, sets cookie, and logs out cleanly', async () => {
    const uniqueEmail = `reader.${Date.now()}@libracore.local`;
    const agent = request.agent(app);

    const regRes = await agent.post('/api/auth/register').send({
      email: uniqueEmail,
      password: 'ReaderPassword123',
      fullName: 'Test Reader',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.role).toBe('MEMBER');
    expect(regRes.body.data.user.member.memberCode).toMatch(/^MEM-\d+$/);

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const postLogoutMe = await agent.get('/api/auth/me');
    expect(postLogoutMe.status).toBe(401);

    await prisma.auditLog.deleteMany({ where: { entityId: regRes.body.data.user.id } });
    await prisma.member.deleteMany({ where: { userId: regRes.body.data.user.id } });
    await prisma.user.deleteMany({ where: { id: regRes.body.data.user.id } });
  });
});