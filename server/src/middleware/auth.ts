import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export type AuthRole = 'admin' | 'analyst';

export interface AuthContext {
  userId: string;
  name: string;
  email: string;
  role: AuthRole;
}

export const requireAuth: RequestHandler = (request, response, next) => {
  const token = request.cookies?.healthcare_session as string | undefined;
  const jwtSecret = process.env.JWT_SECRET;

  if (!token || !jwtSecret) {
    response.status(401).json({ error: 'Authentication required.' });
    return;
  }

  void (async () => {
    try {
      const payload = jwt.verify(token, jwtSecret);
      if (typeof payload === 'string' || typeof payload.sub !== 'string') {
        response.status(401).json({ error: 'Invalid session.' });
        return;
      }

      const user = await User.findById(payload.sub).select('_id name email role');
      if (!user) {
        response.status(401).json({ error: 'Session user no longer exists.' });
        return;
      }

      response.locals.auth = {
        userId: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role as AuthRole,
      } satisfies AuthContext;
      next();
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        response.status(401).json({ error: 'Invalid or expired session.' });
        return;
      }

      response.status(503).json({ error: 'Unable to verify the session.' });
    }
  })();
};

export function requireRole(...allowedRoles: AuthRole[]): RequestHandler {
  return (_request, response, next) => {
    const auth = response.locals.auth as AuthContext | undefined;
    if (!auth || !allowedRoles.includes(auth.role)) {
      response.status(403).json({ error: 'You do not have permission to do that.' });
      return;
    }

    next();
  };
}