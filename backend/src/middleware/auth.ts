import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';
import { verifyToken } from '../utils/token.js';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

/** Protects a route: requires "Authorization: Bearer <token>". */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Please log in to continue', 'NO_TOKEN');
  }

  try {
    req.userId = verifyToken(token);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError(401, 'Your session has expired. Please log in again', 'TOKEN_EXPIRED');
    }
    throw new AppError(401, 'Invalid token. Please log in again', 'INVALID_TOKEN');
  }
  next();
};
