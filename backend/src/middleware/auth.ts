import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { jwtConfig } from '../config/jwt';
import { prisma } from '../config/database';
import { UnauthorizedError, ForbiddenError } from './errorHandler';
import { User, UserRole } from '@prisma/client';

// Extend Express Request to include user
declare global {
    namespace Express {
        interface Request {
            user?: User;
            userId?: string;
        }
    }
}

interface JWTPayload {
    userId: string;
    email: string;
    role: UserRole;
}

/**
 * Middleware to authenticate JWT tokens
 */
export const authenticate = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw UnauthorizedError('No token provided');
        }

        const token = authHeader.split(' ')[1];

        // Verify token
        const decoded = jwt.verify(token, jwtConfig.accessToken.secret) as JWTPayload;

        // Get user from database
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
        });

        if (!user) {
            throw UnauthorizedError('User not found');
        }

        if (user.status !== 'ACTIVE') {
            throw ForbiddenError('Account is not active');
        }

        // Attach user to request
        req.user = user;
        req.userId = user.id;

        next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            next(UnauthorizedError('Token expired'));
        } else if (error instanceof jwt.JsonWebTokenError) {
            next(UnauthorizedError('Invalid token'));
        } else {
            next(error);
        }
    }
};

/**
 * Optional authentication - attaches user if token present but doesn't require it
 */
export const optionalAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, jwtConfig.accessToken.secret) as JWTPayload;

        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
        });

        if (user && user.status === 'ACTIVE') {
            req.user = user;
            req.userId = user.id;
        }

        next();
    } catch (error) {
        // Token invalid or expired, continue without user
        next();
    }
};

/**
 * Middleware to check user roles
 */
export const authorize = (...roles: UserRole[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return next(UnauthorizedError('Authentication required'));
        }

        if (!roles.includes(req.user.role)) {
            return next(ForbiddenError('Insufficient permissions'));
        }

        next();
    };
};

/**
 * Middleware to check if user is admin
 */
export const isAdmin = authorize('ADMIN');

/**
 * Middleware to check if user is moderator or admin
 */
export const isModerator = authorize('ADMIN', 'MODERATOR');
