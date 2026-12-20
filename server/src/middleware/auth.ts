import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User, UserRole } from '../models/User';

export interface JwtPayload {
  userId: string;
  role: UserRole;
  name: string;
  tokenVersion?: number;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

export function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'am-boost-service-dev-secret-change-in-prod';
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
    return;
  }

  const token = header.slice(7).trim();
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    const dbUser = await User.findById(decoded.userId)
      .select('role name isBanned tokenVersion')
      .lean();
    if (!dbUser) {
      res.status(401).json({ success: false, message: 'Account no longer exists.' });
      return;
    }
    if (dbUser.isBanned) {
      res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Contact AM Boost Service support.',
      });
      return;
    }
    if ((decoded.tokenVersion ?? 0) !== (dbUser.tokenVersion ?? 0)) {
      res.status(401).json({
        success: false,
        message: 'Session was logged out from all devices. Please log in again.',
      });
      return;
    }
    req.user = {
      userId: String(dbUser._id),
      role: dbUser.role,
      name: dbUser.name,
    };
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'Admin privileges required to access this resource.',
    });
    return;
  }
  next();
}
