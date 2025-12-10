import jwt from 'jsonwebtoken';
import { envConfig } from '../config/env.validation';
import { UserRole } from '../enums';

interface JWTPayload {
  userId: number;
  role: UserRole;
}

export const generateAccessToken = (userId: number, role: UserRole): string => {
  return jwt.sign({ userId, role }, envConfig.jwt.accessSecret, {
    expiresIn: envConfig.jwt.accessExpiry,
  });
};

export const generateRefreshToken = (userId: number, role: UserRole): string => {
  return jwt.sign({ userId, role }, envConfig.jwt.refreshSecret, {
    expiresIn: envConfig.jwt.refreshExpiry,
  });
};

export const verifyAccessToken = (token: string): JWTPayload => {
  return jwt.verify(token, envConfig.jwt.accessSecret) as JWTPayload;
};

export const verifyRefreshToken = (token: string): JWTPayload => {
  return jwt.verify(token, envConfig.jwt.refreshSecret) as JWTPayload;
};