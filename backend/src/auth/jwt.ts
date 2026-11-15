import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET =
  process.env.JWT_SECRET || 'dev-jwt-secret-do-not-use-in-production-min-32-chars';

export interface TokenPayload {
  studentId: string;
  email: string;
  name: string;
}

// Extend Express Request interface to carry authenticated studentId
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      studentId?: string;
      studentEmail?: string;
    }
  }
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}

/**
 * Authentication middleware enforcing Non-Negotiable Rule 2:
 * student_id always comes from the authenticated token, never from model output or request bodies.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing or malformed Authorization header with Bearer token.',
    });
    return;
  }

  const token = authHeader.substring(7);

  try {
    const payload = verifyToken(token);
    req.studentId = payload.studentId;
    req.studentEmail = payload.email;
    next();
  } catch {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid, expired, or tampered authentication token.',
    });
  }
}
