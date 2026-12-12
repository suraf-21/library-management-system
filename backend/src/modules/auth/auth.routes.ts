import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { createRateLimiter } from '../../middleware/rateLimit.js';
import {
  loginController,
  logoutController,
  meController,
  registerController,
} from './auth.controller.js';

export const authRouter = Router();

const authLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 25,
  message: 'Too many authentication attempts. Wait a minute and try again.',
});

authRouter.post('/register', authLimiter, registerController);
authRouter.post('/login', authLimiter, loginController);
authRouter.post('/logout', logoutController);
authRouter.get('/me', requireAuth, meController);