import bcrypt from 'bcryptjs';
import { Router, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth, type AuthContext } from '../middleware/auth.js';
import { User } from '../models/User.js';

const router = Router();
const sessionCookie = 'healthcare_session';
const sessionDurationMs = 8 * 60 * 60 * 1000;

router.post('/login', async (request: Request, response: Response) => {
  const email = typeof request.body?.email === 'string'
    ? request.body.email.trim().toLowerCase()
    : '';
  const password = typeof request.body?.password === 'string'
    ? request.body.password
    : '';
  const jwtSecret = process.env.JWT_SECRET;

  if (!email || !password) {
    response.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  if (!jwtSecret) {
    response.status(503).json({ error: 'Authentication is not configured.' });
    return;
  }

  try {
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      response.status(401).json({ error: 'Unable to sign in. Check your credentials.' });
      return;
    }

    const token = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      jwtSecret,
      { expiresIn: '8h' },
    );

    response.cookie(sessionCookie, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: sessionDurationMs,
      path: '/api',
    });
    response.json({
      data: {
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch {
    response.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

router.post('/logout', (_request: Request, response: Response) => {
  response.clearCookie(sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api',
  });
  response.status(204).end();
});

router.get('/me', requireAuth, (_request: Request, response: Response) => {
  const user = response.locals.auth as AuthContext;
  response.json({
    data: {
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

export default router;