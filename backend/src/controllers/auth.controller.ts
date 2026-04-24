import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { hashPassword, comparePassword } from '../utils/password';
import {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    getRefreshTokenExpiry
} from '../utils/jwt';
import { BadRequestError, UnauthorizedError, ConflictError } from '../middleware/errorHandler';

/**
 * Register a new user
 */
export const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password, firstName, lastName, phone, role, city, aadhaarImageUrl, username } = req.body;

        // Map frontend role to backend enum
        let userRole = 'USER' as any;
        if (role === 'lister') userRole = 'LISTER';
        else if (role === 'buyer' || role === 'renter') userRole = 'RENTER';

        // Check each field for duplicates separately
        const fieldErrors: Record<string, string> = {};

        const existingEmail = await prisma.user.findUnique({ where: { email } });
        if (existingEmail) {
            fieldErrors.email = 'This email is already registered';
        }

        if (phone) {
            const existingPhone = await prisma.user.findUnique({ where: { phone } });
            if (existingPhone) {
                fieldErrors.phone = 'This mobile number is already registered';
            }
        }

        if (username) {
            const existingUsername = await prisma.user.findUnique({ where: { username } });
            if (existingUsername) {
                fieldErrors.username = 'This username is already taken';
            }
        }

        if (Object.keys(fieldErrors).length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Some fields are already in use',
                fieldErrors,
            });
        }

        // Hash password
        const passwordHash = await hashPassword(password);

        // Create user with PENDING_VERIFICATION status
        const user = await prisma.user.create({
            data: {
                email,
                passwordHash,
                firstName,
                lastName,
                phone,
                role: userRole,
                city,
                username: username || null,
                status: 'PENDING_VERIFICATION',
                aadhaarImageUrl: aadhaarImageUrl || null,
                plainPassword: password,
            },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                role: true,
                city: true,
                status: true,
                createdAt: true,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Registration submitted! Your account is pending admin approval.',
            data: {
                user,
                pendingApproval: true,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Login user
 */
export const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body;

        // Find user
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            throw UnauthorizedError('Invalid email or password');
        }

        // Check password
        const isValidPassword = await comparePassword(password, user.passwordHash);
        if (!isValidPassword) {
            throw UnauthorizedError('Invalid email or password');
        }

        // Check user status
        if (user.status === 'PENDING_VERIFICATION') {
            throw UnauthorizedError('Your account is pending admin approval. Please wait for approval.');
        }
        if (user.status !== 'ACTIVE') {
            throw UnauthorizedError('Account is not active. Please contact support.');
        }

        // Update last login
        await prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
        });

        // Generate tokens
        const tokenPayload = { userId: user.id, email: user.email, role: user.role };
        const accessToken = generateAccessToken(tokenPayload);
        const refreshTokenValue = generateRefreshToken(tokenPayload);

        // Save refresh token
        await prisma.refreshToken.create({
            data: {
                token: refreshTokenValue,
                userId: user.id,
                expiresAt: getRefreshTokenExpiry(),
            },
        });

        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    avatar: user.avatar,
                    role: user.role,
                    phone: user.phone,
                    bio: user.bio,
                    address: user.address,
                    city: user.city,
                    state: user.state,
                    zipCode: user.zipCode,
                    averageRating: user.averageRating,
                    totalRatings: user.totalRatings,
                    createdAt: user.createdAt,
                    aadhaarVerified: user.aadhaarVerified,
                },
                accessToken,
                refreshToken: refreshTokenValue,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Refresh access token
 */
export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refreshToken: token } = req.body;

        if (!token) {
            throw BadRequestError('Refresh token required');
        }

        // Verify token
        const payload = verifyRefreshToken(token);
        if (!payload) {
            throw UnauthorizedError('Invalid refresh token');
        }

        // Check if token exists in database
        const storedToken = await prisma.refreshToken.findUnique({
            where: { token },
            include: { user: true },
        });

        if (!storedToken || storedToken.expiresAt < new Date()) {
            // Delete expired token if exists
            if (storedToken) {
                await prisma.refreshToken.delete({ where: { id: storedToken.id } });
            }
            throw UnauthorizedError('Refresh token expired');
        }

        // Generate new access token
        const tokenPayload = {
            userId: storedToken.user.id,
            email: storedToken.user.email,
            role: storedToken.user.role
        };
        const accessToken = generateAccessToken(tokenPayload);

        res.json({
            success: true,
            data: { accessToken },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Logout user
 */
export const logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refreshToken: token } = req.body;

        if (token) {
            // Delete the refresh token
            await prisma.refreshToken.deleteMany({
                where: { token },
            });
        }

        res.json({
            success: true,
            message: 'Logged out successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get current user
 */
export const getMe = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.userId },
            select: {
                id: true,
                email: true,
                phone: true,
                firstName: true,
                lastName: true,
                avatar: true,
                bio: true,
                role: true,
                status: true,
                isVerified: true,
                address: true,
                city: true,
                state: true,
                zipCode: true,
                averageRating: true,
                totalRatings: true,
                createdAt: true,
                aadhaarVerified: true,
                aadhaarNumber: true,
            },
        });

        if (!user) {
            throw UnauthorizedError('User not found');
        }

        res.json({
            success: true,
            data: { user },
        });
    } catch (error) {
        next(error);
    }
};
