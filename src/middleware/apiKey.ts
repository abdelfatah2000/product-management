import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { envConfig } from '../config/env.validation';


export const validateApiKey = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers['api-key'] as string;
  
  if (!apiKey) {
    throw new AppError(
      'API key is required',
      401,
      undefined,
      undefined,
      'API_KEY_REQUIRED',
      {
        header: 'api-key',
      }
    );
  }

  const validApiKey = envConfig.apiKey;
  if (!validApiKey) {
    throw new AppError(
      'API key authentication not configured',
      500,
      undefined,
      undefined,
      'API_KEY_NOT_CONFIGURED'
    );
  }

  if (apiKey !== validApiKey) {
    throw new AppError(
      'Invalid API key',
      401,
      'errors:token_invalid',
      undefined,
      'INVALID_API_KEY'
    );
  }

  next();
});

