import 'dotenv/config';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

function assertProductionSecrets() {
  if (process.env.NODE_ENV === 'production') {
    const weakSecrets = ['change-me', 'secret', 'dev-secret', 'libracore-secret'];
    if (
      !env.JWT_SECRET ||
      env.JWT_SECRET.length < 16 ||
      weakSecrets.some((w) => env.JWT_SECRET.toLowerCase().includes(w))
    ) {
      throw new Error(
        'Production startup blocked: set a strong JWT_SECRET (16+ characters) in the environment.',
      );
    }
  }
}

async function start() {
  assertProductionSecrets();
  await prisma.$connect();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`LibraCore backend listening on port ${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}. Closing server gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

start().catch(async (err) => {
  console.error('Failed to start LibraCore backend:', err);
  await prisma.$disconnect();
  process.exit(1);
});