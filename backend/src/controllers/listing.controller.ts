import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { NotFoundError, ForbiddenError, BadRequestError } from '../middleware/errorHandler';

/**
 * Get all listings with filtering and pagination
 */
export const getListings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const skip = (page - 1) * limit;

        const categoryId = req.query.categoryId as string || req.query.category as string;
        const minPrice = parseFloat(req.query.minPrice as string) || 0;
        const maxPrice = parseFloat(req.query.maxPrice as string) || undefined;
        const city = req.query.city as string;
        const sortBy = req.query.sortBy as string || 'createdAt';
        const sortOrder = req.query.sortOrder as 'asc' | 'desc' || 'desc';

        const whereClause: any = {
            status: 'ACTIVE',
            isAvailable: true,
        };

        if (categoryId) whereClause.categoryId = categoryId;
        if (city) whereClause.city = { contains: city, mode: 'insensitive' };
        if (minPrice || maxPrice) {
            whereClause.pricePerDay = {
                ...(minPrice && { gte: minPrice }),
                ...(maxPrice && { lte: maxPrice }),
            };
        }

        const [listings, total] = await Promise.all([
            prisma.listing.findMany({
                where: whereClause,
                include: {
                    images: { orderBy: { order: 'asc' } },
                    category: { select: { id: true, name: true, slug: true } },
                    owner: {
                        select: { id: true, firstName: true, lastName: true, avatar: true, averageRating: true },
                    },
                    _count: { select: { favorites: true } },
                },
                orderBy: { [sortBy]: sortOrder },
                skip,
                take: limit,
            }),
            prisma.listing.count({ where: whereClause }),
        ]);

        // Add isFavorited flag if user is authenticated
        const listingsWithFavorite = await Promise.all(
            listings.map(async (listing) => {
                let isFavorited = false;
                if (req.userId) {
                    const favorite = await prisma.favorite.findUnique({
                        where: {
                            userId_listingId: { userId: req.userId, listingId: listing.id },
                        },
                    });
                    isFavorited = !!favorite;
                }
                return { ...listing, isFavorited };
            })
        );

        res.json({
            success: true,
            data: {
                listings: listingsWithFavorite,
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
 * Search listings
 */
export const searchListings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const query = req.query.q as string;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const skip = (page - 1) * limit;

        if (!query) {
            throw BadRequestError('Search query is required');
        }

        const [listings, total] = await Promise.all([
            prisma.listing.findMany({
                where: {
                    status: 'ACTIVE',
                    isAvailable: true,
                    OR: [
                        { title: { contains: query, mode: 'insensitive' } },
                        { description: { contains: query, mode: 'insensitive' } },
                        { brand: { contains: query, mode: 'insensitive' } },
                    ],
                    ...(req.query.categoryId && { categoryId: req.query.categoryId as string }),
                    ...(req.query.category && { categoryId: req.query.category as string }),
                },
                include: {
                    images: { orderBy: { order: 'asc' } },
                    category: { select: { id: true, name: true, slug: true } },
                    owner: {
                        select: { id: true, firstName: true, lastName: true, avatar: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.listing.count({
                where: {
                    status: 'ACTIVE',
                    isAvailable: true,
                    OR: [
                        { title: { contains: query, mode: 'insensitive' } },
                        { description: { contains: query, mode: 'insensitive' } },
                        { brand: { contains: query, mode: 'insensitive' } },
                    ],
                    ...(req.query.categoryId && { categoryId: req.query.categoryId as string }),
                    ...(req.query.category && { categoryId: req.query.category as string }),
                },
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
 * Get nearby listings based on coordinates
 */
export const getNearbyListings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const lat = parseFloat(req.query.lat as string);
        const lng = parseFloat(req.query.lng as string);
        const radius = parseFloat(req.query.radius as string) || 10; // km
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const skip = (page - 1) * limit;

        if (!lat || !lng) {
            throw BadRequestError('Latitude and longitude are required');
        }

        // For simplicity, using a bounding box approximation
        // In production, use PostGIS or similar for accurate distance calculations
        const latDelta = radius / 111; // ~111km per degree of latitude
        const lngDelta = radius / (111 * Math.cos(lat * (Math.PI / 180)));

        const [listings, total] = await Promise.all([
            prisma.listing.findMany({
                where: {
                    status: 'ACTIVE',
                    isAvailable: true,
                    latitude: {
                        gte: lat - latDelta,
                        lte: lat + latDelta,
                    },
                    longitude: {
                        gte: lng - lngDelta,
                        lte: lng + lngDelta,
                    },
                },
                include: {
                    images: { orderBy: { order: 'asc' } },
                    category: { select: { id: true, name: true, slug: true } },
                    owner: {
                        select: { id: true, firstName: true, lastName: true, avatar: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.listing.count({
                where: {
                    status: 'ACTIVE',
                    isAvailable: true,
                    latitude: {
                        gte: lat - latDelta,
                        lte: lat + latDelta,
                    },
                    longitude: {
                        gte: lng - lngDelta,
                        lte: lng + lngDelta,
                    },
                },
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
 * Get single listing by ID
 */
export const getListing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const listing = await prisma.listing.findUnique({
            where: { id },
            include: {
                images: { orderBy: { order: 'asc' } },
                category: true,
                owner: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        avatar: true,
                        bio: true,
                        averageRating: true,
                        totalRatings: true,
                        createdAt: true,
                    },
                },
                reviews: {
                    include: {
                        reviewer: {
                            select: { id: true, firstName: true, lastName: true, avatar: true },
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 5,
                },
                _count: {
                    select: { reviews: true, favorites: true },
                },
            },
        });

        if (!listing) {
            throw NotFoundError('Listing not found');
        }

        // Increment view count
        await prisma.listing.update({
            where: { id },
            data: { totalViews: { increment: 1 } },
        });

        // Check if favorited
        let isFavorited = false;
        if (req.userId) {
            const favorite = await prisma.favorite.findUnique({
                where: {
                    userId_listingId: { userId: req.userId, listingId: id },
                },
            });
            isFavorited = !!favorite;
        }

        res.json({
            success: true,
            data: { listing: { ...listing, isFavorited } },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new listing
 */
export const createListing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const {
            title,
            description,
            categoryId,
            pricePerHour,
            pricePerDay,
            pricePerWeek,
            pricePerMonth,
            securityDeposit,
            condition,
            brand,
            modelNumber,
            yearOfPurchase,
            specifications,
            address,
            city,
            state,
            zipCode,
            latitude,
            longitude,
            images,
        } = req.body;

        // Verify category exists
        const category = await prisma.category.findUnique({
            where: { id: categoryId },
        });

        if (!category) {
            throw BadRequestError('Invalid category');
        }

        const listing = await prisma.listing.create({
            data: {
                title,
                description,
                categoryId,
                ownerId: req.userId!,
                pricePerHour,
                pricePerDay,
                pricePerWeek,
                pricePerMonth,
                securityDeposit,
                condition,
                brand,
                modelNumber,
                yearOfPurchase,
                specifications,
                address,
                city,
                state,
                zipCode,
                latitude,
                longitude,
                status: 'ACTIVE',
                images: images?.length
                    ? {
                        create: images.map((url: string, index: number) => ({
                            url,
                            order: index,
                            isPrimary: index === 0,
                        })),
                    }
                    : undefined,
            },
            include: {
                images: true,
                category: true,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Listing created successfully',
            data: { listing },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update a listing
 */
export const updateListing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        // Check ownership
        const existing = await prisma.listing.findUnique({
            where: { id },
        });

        if (!existing) {
            throw NotFoundError('Listing not found');
        }

        if (existing.ownerId !== req.userId) {
            throw ForbiddenError('You can only update your own listings');
        }

        const {
            title,
            description,
            categoryId,
            pricePerHour,
            pricePerDay,
            pricePerWeek,
            pricePerMonth,
            securityDeposit,
            condition,
            brand,
            modelNumber,
            yearOfPurchase,
            specifications,
            address,
            city,
            state,
            zipCode,
            latitude,
            longitude,
            status,
            isAvailable,
        } = req.body;

        const listing = await prisma.listing.update({
            where: { id },
            data: {
                ...(title && { title }),
                ...(description && { description }),
                ...(categoryId && { categoryId }),
                ...(pricePerHour !== undefined && { pricePerHour }),
                ...(pricePerDay !== undefined && { pricePerDay }),
                ...(pricePerWeek !== undefined && { pricePerWeek }),
                ...(pricePerMonth !== undefined && { pricePerMonth }),
                ...(securityDeposit !== undefined && { securityDeposit }),
                ...(condition && { condition }),
                ...(brand !== undefined && { brand }),
                ...(modelNumber !== undefined && { modelNumber }),
                ...(yearOfPurchase !== undefined && { yearOfPurchase }),
                ...(specifications !== undefined && { specifications }),
                ...(address !== undefined && { address }),
                ...(city !== undefined && { city }),
                ...(state !== undefined && { state }),
                ...(zipCode !== undefined && { zipCode }),
                ...(latitude !== undefined && { latitude }),
                ...(longitude !== undefined && { longitude }),
                ...(status && { status }),
                ...(isAvailable !== undefined && { isAvailable }),
            },
            include: {
                images: true,
                category: true,
            },
        });

        res.json({
            success: true,
            message: 'Listing updated successfully',
            data: { listing },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a listing
 */
export const deleteListing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        // Check ownership
        const existing = await prisma.listing.findUnique({
            where: { id },
        });

        if (!existing) {
            throw NotFoundError('Listing not found');
        }

        if (existing.ownerId !== req.userId) {
            throw ForbiddenError('You can only delete your own listings');
        }

        // Soft delete
        await prisma.listing.update({
            where: { id },
            data: { status: 'DELETED' },
        });

        res.json({
            success: true,
            message: 'Listing deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Toggle like on a listing
 */
export const toggleLike = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const existing = await prisma.like.findUnique({
            where: {
                userId_listingId: {
                    userId: req.userId!,
                    listingId: id,
                },
            },
        });

        if (existing) {
            await prisma.like.delete({ where: { id: existing.id } });
        } else {
            await prisma.like.create({ data: { userId: req.userId!, listingId: id } });
        }

        const likeCount = await prisma.like.count({ where: { listingId: id } });

        res.json({
            success: true,
            data: {
                liked: !existing,
                likeCount,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get like status for a listing
 */
export const getLikeStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const [liked, likeCount] = await Promise.all([
            prisma.like.findUnique({
                where: {
                    userId_listingId: {
                        userId: req.userId!,
                        listingId: id,
                    },
                },
            }),
            prisma.like.count({ where: { listingId: id } }),
        ]);

        res.json({
            success: true,
            data: {
                liked: !!liked,
                likeCount,
            },
        });
    } catch (error) {
        next(error);
    }
};
