import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { NotFoundError, BadRequestError } from '../middleware/errorHandler';

/**
 * Get user profile by ID
 */

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const currentUserId = req.userId; // Extracted from token by middleware (optional)

        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
                bio: true,
                city: true,
                state: true,
                averageRating: true,
                totalRatings: true,
                createdAt: true,
                isVerified: true,
                _count: {
                    select: {
                        listings: { where: { status: 'ACTIVE' } },
                        followedBy: true, // Follower count
                        following: true,  // Following count
                    },
                },
            },
        });

        if (!user) {
            throw NotFoundError('User not found');
        }

        // Check if current user follows this profile
        let isFollowing = false;
        if (currentUserId && currentUserId !== id) {
            const follow = await prisma.follow.findUnique({
                where: {
                    followerId_followingId: {
                        followerId: currentUserId,
                        followingId: id,
                    },
                },
            });
            isFollowing = !!follow;
        }

        res.json({
            success: true,
            data: {
                user: {
                    ...user,
                    isFollowing,
                    followerCount: user._count.followedBy,
                    followingCount: user._count.following,
                    listingCount: user._count.listings,
                }
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update current user profile
 */
export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const {
            firstName,
            lastName,
            phone,
            bio,
            avatar,
            address,
            city,
            state,
            zipCode,
            latitude,
            longitude,
        } = req.body;

        const user = await prisma.user.update({
            where: { id: req.userId },
            data: {
                ...(firstName && { firstName }),
                ...(lastName && { lastName }),
                ...(phone && { phone }),
                ...(bio !== undefined && { bio }),
                ...(avatar && { avatar }),
                ...(address !== undefined && { address }),
                ...(city !== undefined && { city }),
                ...(state !== undefined && { state }),
                ...(zipCode !== undefined && { zipCode }),
                ...(latitude !== undefined && { latitude }),
                ...(longitude !== undefined && { longitude }),
            },
            select: {
                id: true,
                email: true,
                phone: true,
                firstName: true,
                lastName: true,
                avatar: true,
                bio: true,
                address: true,
                city: true,
                state: true,
                zipCode: true,
                updatedAt: true,
            },
        });

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: { user },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get user's listings
 */
export const getUserListings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        const [listings, total] = await Promise.all([
            prisma.listing.findMany({
                where: {
                    ownerId: id,
                    status: 'ACTIVE',
                },
                include: {
                    images: { where: { isPrimary: true }, take: 1 },
                    category: { select: { name: true, slug: true } },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.listing.count({
                where: { ownerId: id, status: 'ACTIVE' },
            }),
        ]);

        res.json({
            success: true,
            data: {
                listings,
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
 * Get current user's rentals
 */
export const getUserRentals = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const type = req.query.type as string; // 'renting' or 'lending'
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        const whereClause = type === 'lending'
            ? { ownerId: req.userId }
            : { renterId: req.userId };

        const [rentals, total] = await Promise.all([
            prisma.rental.findMany({
                where: whereClause,
                include: {
                    listing: {
                        include: {
                            images: { where: { isPrimary: true }, take: 1 },
                        },
                    },
                    renter: {
                        select: { id: true, firstName: true, lastName: true, avatar: true },
                    },
                    owner: {
                        select: { id: true, firstName: true, lastName: true, avatar: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.rental.count({ where: whereClause }),
        ]);

        res.json({
            success: true,
            data: {
                rentals,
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
 * Get user's favorites
 */
export const getFavorites = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        const [favorites, total] = await Promise.all([
            prisma.favorite.findMany({
                where: { userId: req.userId },
                include: {
                    listing: {
                        include: {
                            images: { where: { isPrimary: true }, take: 1 },
                            category: { select: { name: true, slug: true } },
                            owner: {
                                select: { id: true, firstName: true, lastName: true, avatar: true },
                            },
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.favorite.count({ where: { userId: req.userId } }),
        ]);

        res.json({
            success: true,
            data: {
                favorites: favorites.map(f => f.listing),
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
 * Add listing to favorites
 */
export const addFavorite = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { listingId } = req.params;

        // Check if listing exists
        const listing = await prisma.listing.findUnique({
            where: { id: listingId },
        });

        if (!listing) {
            throw NotFoundError('Listing not found');
        }

        // Check if already favorited
        const existing = await prisma.favorite.findUnique({
            where: {
                userId_listingId: {
                    userId: req.userId!,
                    listingId,
                },
            },
        });

        if (existing) {
            throw BadRequestError('Listing already in favorites');
        }

        await prisma.favorite.create({
            data: {
                userId: req.userId!,
                listingId,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Added to favorites',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Remove listing from favorites
 */
export const removeFavorite = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { listingId } = req.params;

        await prisma.favorite.deleteMany({
            where: {
                userId: req.userId,
                listingId,
            },
        });

        res.json({
            success: true,
            message: 'Removed from favorites',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Follow a user
 */
export const followUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id: followingId } = req.params; // ID of user to follow
        const followerId = req.userId!;

        if (followerId === followingId) {
            throw BadRequestError('Cannot follow yourself');
        }

        // Check if user exists
        const userToFollow = await prisma.user.findUnique({
            where: { id: followingId },
        });

        if (!userToFollow) {
            throw NotFoundError('User not found');
        }

        // Create follow relation (idempotent)
        await prisma.follow.upsert({
            where: {
                followerId_followingId: {
                    followerId,
                    followingId,
                },
            },
            create: {
                followerId,
                followingId,
            },
            update: {}, // No op if already follows
        });

        res.json({
            success: true,
            message: 'Followed successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Unfollow a user
 */
export const unfollowUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id: followingId } = req.params;
        const followerId = req.userId!;

        await prisma.follow.deleteMany({
            where: {
                followerId,
                followingId,
            },
        });

        res.json({
            success: true,
            message: 'Unfollowed successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete current user's account and all associated data
 */
export const deleteAccount = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.userId!;

        // Verify user exists
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            throw NotFoundError('User not found');
        }

        // Delete all user data in a transaction
        await prisma.$transaction(async (tx) => {
            // Delete refresh tokens
            await tx.refreshToken.deleteMany({ where: { userId } });

            // Delete notifications
            await tx.notification.deleteMany({ where: { userId } });

            // Delete follows (both directions)
            await tx.follow.deleteMany({ where: { OR: [{ followerId: userId }, { followingId: userId }] } });

            // Delete favorites and likes
            await tx.favorite.deleteMany({ where: { userId } });
            await tx.like.deleteMany({ where: { userId } });

            // Delete conversation participations and messages
            await tx.message.deleteMany({ where: { OR: [{ senderId: userId }, { receiverId: userId }] } });
            await tx.conversationParticipant.deleteMany({ where: { userId } });

            // Delete reviews (written and received)
            await tx.review.deleteMany({ where: { OR: [{ reviewerId: userId }, { revieweeId: userId }] } });

            // Delete payments
            await tx.payment.deleteMany({ where: { userId } });

            // Delete rentals (as renter or owner)
            await tx.rental.deleteMany({ where: { OR: [{ renterId: userId }, { ownerId: userId }] } });

            // Delete listing images, availability slots, then listings
            const userListings = await tx.listing.findMany({ where: { ownerId: userId }, select: { id: true } });
            const listingIds = userListings.map(l => l.id);
            if (listingIds.length > 0) {
                await tx.listingImage.deleteMany({ where: { listingId: { in: listingIds } } });
                await tx.availabilitySlot.deleteMany({ where: { listingId: { in: listingIds } } });
                await tx.listing.deleteMany({ where: { ownerId: userId } });
            }

            // Finally delete the user
            await tx.user.delete({ where: { id: userId } });
        });

        res.json({
            success: true,
            message: 'Account deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};
