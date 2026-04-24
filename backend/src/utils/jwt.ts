import jwt, { SignOptions, Secret } from 'jsonwebtoken';
import { jwtConfig } from '../config/jwt';
import { UserRole } from '@prisma/client';

interface TokenPayload {
    userId: string;
    email: string;
    role: UserRole;
}

/**
 * Generate access token
 */
export const generateAccessToken = (payload: TokenPayload): string => {
    const secret: Secret = jwtConfig.accessToken.secret;
    const options: SignOptions = {
        expiresIn: jwtConfig.accessToken.expiresIn as jwt.SignOptions['expiresIn'],
    };
    return jwt.sign(payload as object, secret, options);
};

/**
 * Generate refresh token
 */
export const generateRefreshToken = (payload: TokenPayload): string => {
    const secret: Secret = jwtConfig.refreshToken.secret;
    const options: SignOptions = {
        expiresIn: jwtConfig.refreshToken.expiresIn as jwt.SignOptions['expiresIn'],
    };
    return jwt.sign(payload as object, secret, options);
};

/**
 * Verify access token
 */
export const verifyAccessToken = (token: string): TokenPayload | null => {
    try {
        return jwt.verify(token, jwtConfig.accessToken.secret) as TokenPayload;
    } catch {
        return null;
    }
};

/**
 * Verify refresh token
 */
export const verifyRefreshToken = (token: string): TokenPayload | null => {
    try {
        return jwt.verify(token, jwtConfig.refreshToken.secret) as TokenPayload;
    } catch {
        return null;
    }
};

/**
 * Calculate expiry date for refresh token
 */
export const getRefreshTokenExpiry = (): Date => {
    const expiresIn = jwtConfig.refreshToken.expiresIn;
    const now = new Date();

    // Parse expiresIn string (e.g., "7d", "24h", "1m")
    const value = parseInt(expiresIn.slice(0, -1));
    const unit = expiresIn.slice(-1);

    switch (unit) {
        case 'd':
            now.setDate(now.getDate() + value);
            break;
        case 'h':
            now.setHours(now.getHours() + value);
            break;
        case 'm':
            now.setMinutes(now.getMinutes() + value);
            break;
        default:
            now.setDate(now.getDate() + 7); // Default 7 days
    }

    return now;
};
