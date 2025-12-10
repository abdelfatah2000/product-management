import { Request, Response, NextFunction } from 'express';
import User from '../models/user.model';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { AuthRequest } from '../middleware/auth';
import { AlreadyExists, NotFound, BadRequest } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';

export const register = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;
  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    return next(AlreadyExists(req, 'user', 'email', email));
  }
  const user = await User.create({ email, password });
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id, user.role);

  user.refreshToken = refreshToken;
  await user.save();
  res.status(201).json({
    success: true,
    message: req.t('services:user_registered_successfully'),
    data: {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    },
  });
});

export const login = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;
  const user = await User.scope('withPassword').findOne({ where: { email } });
  if (!user) {
    return next(BadRequest(req, 'invalid_credentials'));
  }
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    return next(BadRequest(req, 'invalid_credentials'));
  }

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id, user.role);

  user.refreshToken = refreshToken;
  await user.save();

  res.json({
    success: true,
    message: req.t('services:user_logged_in_successfully'),
    data: {
      user: { id: user.id, email: user.email, role: user.role },
      accessToken,
      refreshToken,
    },
  });
});

export const refreshToken = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { refreshToken } = req.body;
  const decoded = verifyRefreshToken(refreshToken);
  const user = await User.findByPk(decoded.userId);
  if (!user || user.refreshToken !== refreshToken) {
    return next(BadRequest(req, 'invalid_credentials'));
  }

  const newAccess = generateAccessToken(user.id, user.role);
  const newRefresh = generateRefreshToken(user.id, user.role);
  user.refreshToken = newRefresh;
  await user.save();

  res.json({
    success: true,
    message: req.t('services:token_refreshed_successfully'),
    data: {
      accessToken: newAccess,
      refreshToken: newRefresh,
    },
  });
});

export const logout = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await User.findByPk(req.userId);
  if (user) {
    user.refreshToken = undefined;
    await user.save();
  }

  res.json({
    success: true,
    message: req.t('services:user_logged_out_successfully'),
  });
});