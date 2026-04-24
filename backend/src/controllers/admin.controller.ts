import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { NotFoundError, BadRequestError } from '../middleware/errorHandler';

/**
 * Get all users with pagination
 */
export const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 50;
        const skip = (page - 1) * limit;
        const statusFilter = req.query.status as string;

        const whereClause: any = {};
        if (statusFilter) {
            whereClause.status = statusFilter;
        }

        const [users, total, pendingCount] = await Promise.all([
            prisma.user.findMany({
                where: whereClause,
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    username: true,
                    phone: true,
                    avatar: true,
                    bio: true,
                    role: true,
                    status: true,
                    isVerified: true,
                    address: true,
                    city: true,
                    state: true,
                    zipCode: true,
                    latitude: true,
                    longitude: true,
                    aadhaarNumber: true,
                    aadhaarImageUrl: true,
                    aadhaarVerified: true,
                    plainPassword: true,
                    averageRating: true,
                    totalRatings: true,
                    createdAt: true,
                    lastLoginAt: true,
                    _count: {
                        select: {
                            listings: true,
                            rentalsAsRenter: true,
                        }
                    }
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.user.count({ where: whereClause }),
            prisma.user.count({ where: { status: 'PENDING_VERIFICATION' } }),
        ]);

        res.json({
            success: true,
            data: {
                users,
                pendingCount,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit),
                },
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Approve a user (set status to ACTIVE)
 */
export const approveUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const user = await prisma.user.findUnique({ where: { id } });
        if (!user) {
            throw NotFoundError('User not found');
        }

        const updatedUser = await prisma.user.update({
            where: { id },
            data: { status: 'ACTIVE' },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                status: true,
            },
        });

        res.json({
            success: true,
            message: `User ${updatedUser.firstName} ${updatedUser.lastName} has been approved.`,
            data: { user: updatedUser },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Reject a user (set status to BANNED)
 */
export const rejectUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const user = await prisma.user.findUnique({ where: { id } });
        if (!user) {
            throw NotFoundError('User not found');
        }

        const updatedUser = await prisma.user.update({
            where: { id },
            data: { status: 'BANNED' },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                status: true,
            },
        });

        res.json({
            success: true,
            message: `User ${updatedUser.firstName} ${updatedUser.lastName} has been rejected.`,
            data: { user: updatedUser },
        });
    } catch (error) {
        next(error);
    }
};
