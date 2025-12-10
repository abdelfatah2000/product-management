import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { AppError } from './errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { UserRole } from '../enums';
import { envConfig } from '../config/env.validation';

export interface AuthRequest extends Request {
  userId?: number;
  userRole?: UserRole;
}

export const authenticate = asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const apiKey = req.headers['api-key'] as string;
  
  if (!apiKey) {
    throw new AppError('API key is required', 401, undefined, undefined, 'API_KEY_REQUIRED', {
      header: 'api-key',
    });
  }

  // Validate API key
  const validApiKey = envConfig.apiKey;
  if (!validApiKey) {
    throw new AppError('API key authentication not configured', 500, undefined, undefined, 'API_KEY_NOT_CONFIGURED');
  }

  if (apiKey !== validApiKey) {
    throw new AppError('Invalid API key', 401, 'errors:token_invalid', undefined, 'INVALID_API_KEY');
  }

  // Bearer token authentication for user identification
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('No token provided', 401, 'errors:token_required');
  }

  const token = authHeader.substring(7);
  
  try {
    const decoded = verifyAccessToken(token);
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    next();
  } catch (error) {
    throw new AppError('Invalid token', 401, 'errors:token_invalid');
  }
});

export const authorize = (...allowedRoles: UserRole[]) => {
  return asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.userRole) {
      throw new AppError('Access denied', 403, 'errors:access_denied');
    }

    if (!allowedRoles.includes(req.userRole)) {
      throw new AppError('Insufficient permissions', 403, 'errors:insufficient_permissions');
    }

    next();
  });
};