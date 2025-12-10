import { Request, Response, NextFunction } from 'express';
import { ValidationError } from 'sequelize';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import logger from '../utils/logger';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  translationKey?: string;
  translationParams?: Record<string, any>;
  errorCode?: string;
  errorDetails?: Record<string, any>;

  constructor(
    message: string,
    statusCode: number,
    translationKey?: string,
    translationParams?: Record<string, any>,
    errorCode?: string,
    errorDetails?: Record<string, any>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.translationKey = translationKey;
    this.translationParams = translationParams;
    this.errorCode = errorCode;
    this.errorDetails = errorDetails;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class DatabaseError extends AppError {
  constraint?: string;
  table?: string;
  column?: string;
  detail?: string;

  constructor(
    message: string,
    statusCode: number,
    constraint?: string,
    table?: string,
    column?: string,
    detail?: string
  ) {
    super(message, statusCode);
    this.constraint = constraint;
    this.table = table;
    this.column = column;
    this.detail = detail;
    this.name = 'DatabaseError';
  }
}
const pgError = (error: any): boolean => {
  return error && typeof error.code === 'string' && error.code.match(/^[0-9A-Z]{5}$/);
};

const handlepgError = (error: any, req: Request): DatabaseError | null => {
  const pgCode = error.code;
  const constraint = error.constraint;
  const detail = error.detail;
  const table = error.table;
  const column = error.column;

  if (pgCode === '23505') { 
    return new DatabaseError(
      req.t('errors:unique_violation', { detail }),
      409,
      constraint,
      table,
      column,
      detail
    );
  }
  if (pgCode === '23503') {
    return new DatabaseError(
      req.t('errors:foreign_key_violation', { detail }),
      409,
      constraint,
      table,
      column,
      detail
    );
  }

  return null;
};


export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = 500;
  let message = req.t('errors:internal_server_error');
  let errorCode = 'INTERNAL_SERVER_ERROR';
  let errorDetails: Record<string, any> = {};

  const originalError = (err as any).original || err;
  if (pgError(originalError)) {
    const dbErr = handlepgError(originalError, req);
    if(dbErr) {
      statusCode = dbErr.statusCode;
      message = dbErr.message;
      errorCode = dbErr.statusCode === 409 ? 'UNIQUE_VIOLATION' : 'FOREIGN_KEY_VIOLATION';
      errorDetails = {
        constraint: dbErr.constraint,
        table: dbErr.table,
        column: dbErr.column,
        detail: dbErr.detail,
      };
    }
  }
  
  if (err instanceof ValidationError) {
    statusCode = 400;
    message = req.t('errors:validation_error');
    errorCode = 'VALIDATION_ERROR';
    errorDetails = {
      errors: err.errors.map(e => ({
        field: e.path,
        message: e.message,
      })),
    };
  }

  else if (err instanceof TokenExpiredError) {
    statusCode = 401;
    message = req.t('errors:token_expired');
    errorCode = 'TOKEN_EXPIRED';
  } else if (err instanceof JsonWebTokenError) {
    statusCode = 401;
    message = req.t('errors:token_invalid');
    errorCode = 'TOKEN_INVALID';
  }

  else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.translationKey 
      ? req.t(err.translationKey, err.translationParams) 
      : err.message;
    errorCode = err.errorCode || getErrorCodeFromStatusCode(err.statusCode);
    errorDetails = err.errorDetails || {};
  }

  else if (err instanceof Error) {
    message = err.message;
    errorCode = 'INTERNAL_SERVER_ERROR';
  }


  logger.error('Error occurred:', {
    message: err.message,
    statusCode,
    errorCode,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
  });

  res.status(statusCode).json({
    success: false,
    message,
    error: {
      code: errorCode,
      details: errorDetails,
    },
  });
};

const getErrorCodeFromStatusCode = (statusCode: number): string => {
  switch (statusCode) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 422:
      return 'UNPROCESSABLE_ENTITY';
    case 500:
      return 'INTERNAL_SERVER_ERROR';
    default:
      return 'ERROR';
  }
};

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: req.t('errors:route_not_found', { route: req.originalUrl }),
    error: {
      code: 'ROUTE_NOT_FOUND',
      details: {
        route: req.originalUrl,
        method: req.method,
      },
    },
  });
};

export const AlreadyExists = (req: Request, entityKey: string, field?: string, value?: any) => {
  const entity = req.t(`common:entities.${entityKey}`);
  let message: string;


  if (field && value) {
    const fieldName = req.t(`common:fields.${field}`);
    message = req.t('errors:entity_with_field_exists', { 
      entity, 
      field: fieldName, 
      value 
    });
  } else {
    message = req.t('errors:entity_already_exists', { entity });
  }
  return new AppError(message, 400, undefined, undefined, 'ALREADY_EXISTS', {
    entity: entityKey,
    field,
    value,
  });
}

export const NotFound = (req: Request, entityKey: string) => {
  const entity = req.t(`common:entities.${entityKey}`);
  const message = req.t('errors:entity_not_found', { entity });
    
  return new AppError(message, 404, undefined, undefined, 'NOT_FOUND', {
    entity: entityKey,
  });
}

export const BadRequest = (req: Request, message: string) => {
  return new AppError(req.t(`services:${message}`), 400);
}

