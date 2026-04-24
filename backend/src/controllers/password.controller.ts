import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { hashPassword } from '../utils/password';
import { BadRequestError, NotFoundError } from '../middleware/errorHandler';
import crypto from 'crypto';

// In-memory OTP store (for production, use Redis or a DB table)
const otpStore = new Map<string, { otp: string; userId: string; expiresAt: Date }>();

/**
 * Generate a 6-digit OTP
 */
const generateOTP = (): string => {
    return crypto.randomInt(100000, 999999).toString();
};

/**
 * Request password reset - sends OTP to email or phone
 * POST /api/auth/forgot-password
 */
export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { identifier } = req.body; // email or phone number

        if (!identifier) {
            throw BadRequestError('Please provide an email address or mobile number');
        }

        // Determine if identifier is email or phone
        const isEmail = identifier.includes('@');

        // Find user by email or phone
        const user = await prisma.user.findFirst({
            where: isEmail
                ? { email: identifier.toLowerCase().trim() }
                : { phone: identifier.trim() },
            select: {
                id: true,
                email: true,
                phone: true,
                firstName: true,
            },
        });

        if (!user) {
            throw NotFoundError('No account found with this ' + (isEmail ? 'email' : 'phone number'));
        }

        // Generate OTP
        const otp = generateOTP();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry

        // Store OTP (keyed by identifier for lookup during verification)
        const storeKey = identifier.toLowerCase().trim();
        otpStore.set(storeKey, { otp, userId: user.id, expiresAt });

        // In production, send OTP via email/SMS service
        // For now, we log it (and return it in dev mode for testing)
        console.log(`🔑 OTP for ${identifier}: ${otp}`);

        const maskedContact = isEmail
            ? user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3')
            : user.phone ? user.phone.replace(/(\d{2})\d+(\d{2})/, '$1******$2') : '';

        res.json({
            success: true,
            message: `OTP sent to ${maskedContact}`,
            data: {
                method: isEmail ? 'email' : 'phone',
                maskedContact,
                // Include OTP in development mode for testing
                ...(process.env.NODE_ENV !== 'production' && { devOtp: otp }),
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Verify OTP
 * POST /api/auth/verify-otp
 */
export const verifyOTP = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { identifier, otp } = req.body;

        if (!identifier || !otp) {
            throw BadRequestError('Identifier and OTP are required');
        }

        const storeKey = identifier.toLowerCase().trim();
        const stored = otpStore.get(storeKey);

        if (!stored) {
            throw BadRequestError('No OTP request found. Please request a new OTP.');
        }

        if (new Date() > stored.expiresAt) {
            otpStore.delete(storeKey);
            throw BadRequestError('OTP has expired. Please request a new one.');
        }

        if (stored.otp !== otp.trim()) {
            throw BadRequestError('Invalid OTP. Please try again.');
        }

        // Generate a reset token for the next step
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 min

        // Replace OTP entry with reset token
        otpStore.set(storeKey, { otp: resetToken, userId: stored.userId, expiresAt: resetExpiry });

        res.json({
            success: true,
            message: 'OTP verified successfully',
            data: {
                resetToken,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Reset password with verified token
 * POST /api/auth/reset-password
 */
export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { identifier, resetToken, newPassword } = req.body;

        if (!identifier || !resetToken || !newPassword) {
            throw BadRequestError('Identifier, reset token, and new password are required');
        }

        if (newPassword.length < 8) {
            throw BadRequestError('Password must be at least 8 characters');
        }

        const storeKey = identifier.toLowerCase().trim();
        const stored = otpStore.get(storeKey);

        if (!stored) {
            throw BadRequestError('Invalid or expired reset session. Please start over.');
        }

        if (new Date() > stored.expiresAt) {
            otpStore.delete(storeKey);
            throw BadRequestError('Reset session expired. Please start over.');
        }

        if (stored.otp !== resetToken) {
            throw BadRequestError('Invalid reset token.');
        }

        // Hash new password and update
        const passwordHash = await hashPassword(newPassword);
        await prisma.user.update({
            where: { id: stored.userId },
            data: { passwordHash },
        });

        // Clean up
        otpStore.delete(storeKey);

        // Invalidate all existing refresh tokens for security
        await prisma.refreshToken.deleteMany({
            where: { userId: stored.userId },
        });

        res.json({
            success: true,
            message: 'Password reset successfully. Please log in with your new password.',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Resend OTP
 * POST /api/auth/resend-otp
 */
export const resendOTP = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { identifier } = req.body;

        if (!identifier) {
            throw BadRequestError('Please provide an email address or mobile number');
        }

        const isEmail = identifier.includes('@');
        const storeKey = identifier.toLowerCase().trim();

        // Find user
        const user = await prisma.user.findFirst({
            where: isEmail
                ? { email: storeKey }
                : { phone: identifier.trim() },
            select: { id: true, email: true, phone: true },
        });

        if (!user) {
            throw NotFoundError('No account found');
        }

        // Generate new OTP
        const otp = generateOTP();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        otpStore.set(storeKey, { otp, userId: user.id, expiresAt });

        console.log(`🔑 Resent OTP for ${identifier}: ${otp}`);

        const maskedContact = isEmail
            ? user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3')
            : user.phone ? user.phone.replace(/(\d{2})\d+(\d{2})/, '$1******$2') : '';

        res.json({
            success: true,
            message: `New OTP sent to ${maskedContact}`,
            data: {
                method: isEmail ? 'email' : 'phone',
                maskedContact,
                ...(process.env.NODE_ENV !== 'production' && { devOtp: otp }),
            },
        });
    } catch (error) {
        next(error);
    }
};
