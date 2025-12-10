import { Request, Response, NextFunction } from 'express';
import User from '../models/user.model';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { asyncHandler } from '../utils/asyncHandler';
import { AlreadyExists } from '../middleware/errorHandler';
import { UserRole } from '../enums';

export const addAdmin = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;
  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    return next(AlreadyExists(req, 'user', 'email', email));
  }
  const user = await User.create({ email, password, role: UserRole.ADMIN });
  res.status(201).json({
    success: true,
    message: req.t('services:admin_added_successfully'),
  });
});