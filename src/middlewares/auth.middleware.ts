import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { User } from '../models/User.js';
import { Role } from '../types/index.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role | string;
  name: string;
  organizationId?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      organizationId?: string | null;
    }
  }
}

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('No authentication token provided');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, env.JWT_SECRET) as {
      id: string;
      email: string;
      role: Role | string;
      organizationId?: string | null;
    };

    const user = await User.findById(decoded.id).select('id email name role organizationId');

    if (!user) {
      throw ApiError.unauthorized('User not found or token is invalid');
    }

    const orgId = user.organizationId ? user.organizationId.toString() : null;
    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: orgId
    };
    req.organizationId =
      user.role === Role.PLATFORM_ADMIN
        ? (req.headers['x-organization-id'] as string) || orgId
        : orgId;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(ApiError.unauthorized('Invalid or expired authentication token'));
    } else {
      next(error);
    }
  }
};

export const optionalAuthenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const headerOrgId = (req.headers['x-organization-id'] as string) || null;
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.organizationId = headerOrgId;
      return next();
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, env.JWT_SECRET) as { id: string };
    const user = await User.findById(decoded.id).select('id email name role organizationId');

    if (user) {
      const orgId = user.organizationId ? user.organizationId.toString() : null;
      req.user = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: orgId
      };
      req.organizationId = user.role === Role.PLATFORM_ADMIN ? headerOrgId || orgId : orgId;
    } else {
      req.organizationId = headerOrgId;
    }
    next();
  } catch {
    req.organizationId = (req.headers['x-organization-id'] as string) || null;
    next();
  }
};

export const authorize = (...allowedRoles: (Role | string)[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden('Insufficient permissions for this action'));
    }

    next();
  };
};
