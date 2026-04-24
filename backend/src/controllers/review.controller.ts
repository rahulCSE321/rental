import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { NotFoundError, BadRequestError, ForbiddenError } from '../middleware/errorHandler';

/**
 * Create a review for a completed rental
 */
export const createReview = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { rentalId, rating, comment } = req.body;

        // Get rental
        const rental = await prisma.rental.findUnique({
            where: { id: rentalId },
            include: { listing: true },
        });

        if (!rental) {
            throw NotFoundError('Rental not found');
        }

        // Only renter can leave a review
        if (rental.renterId !== req.userId) {
            throw ForbiddenError('Only the renter can leave a review');
        }

        // Can only review completed rentals
        if (rental.status !== 'COMPLETED') {
            throw BadRequestError('Can only review completed rentals');
        }

        // Check if already reviewed
        const existingReview = await prisma.review.findUnique({
            where: { rentalId },
        });

        if (existingReview) {
            throw BadRequestError('Review already exists for this rental');
        }

        // Create review
        const review = await prisma.review.create({
            data: {
                rentalId,
                listingId: rental.listingId,
                reviewerId: req.userId!,
                revieweeId: rental.ownerId,
                rating,
                comment,
            },
            include: {
                reviewer: {
                    select: { id: true, firstName: true, lastName: true, avatar: true },
                },
            },
        });

        // Update listing average rating
        const listingReviews = await prisma.review.aggregate({
            where: { listingId: rental.listingId },
            _avg: { rating: true },
            _count: { rating: true },
        });

        await prisma.listing.update({
            where: { id: rental.listingId },
            data: {
                averageRating: listingReviews._avg.rating || 0,
                totalRatings: listingReviews._count.rating,
            },
        });

        // Update owner average rating
        const ownerReviews = await prisma.review.aggregate({
            where: { revieweeId: rental.ownerId },
            _avg: { rating: true },
            _count: { rating: true },
        });

        await prisma.user.update({
            where: { id: rental.ownerId },
            data: {
                averageRating: ownerReviews._avg.rating || 0,
                totalRatings: ownerReviews._count.rating,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Review submitted',
            data: { review },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create a review for a listing (finds rental automatically)
 */
export const createListingReview = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { listingId, rating, comment } = req.body;

        // Get the listing to find the owner
        const listing = await prisma.listing.findUnique({
            where: { id: listingId },
        });

        if (!listing) {
            throw NotFoundError('Listing not found');
        }

        if (listing.ownerId === req.userId) {
            throw BadRequestError('Cannot review your own listing');
        }

        // Find user's rental for this listing (any status)
        const rental = await prisma.rental.findFirst({
            where: {
                listingId,
                renterId: req.userId,
            },
            orderBy: { createdAt: 'desc' },
        });

        if (!rental) {
            throw BadRequestError('You need to have rented this item to leave a review');
        }

        // Check if already reviewed this rental
        const existingReview = await prisma.review.findUnique({
            where: { rentalId: rental.id },
        });

        if (existingReview) {
            throw BadRequestError('You have already reviewed this item');
        }

        // Create review
        const review = await prisma.review.create({
            data: {
                rentalId: rental.id,
                listingId,
                reviewerId: req.userId!,
                revieweeId: listing.ownerId,
                rating,
                comment,
            },
            include: {
                reviewer: {
                    select: { id: true, firstName: true, lastName: true, avatar: true },
                },
            },
        });

        // Update listing average rating
        const listingReviews = await prisma.review.aggregate({
            where: { listingId },
            _avg: { rating: true },
            _count: { rating: true },
        });

        await prisma.listing.update({
            where: { id: listingId },
            data: {
                averageRating: listingReviews._avg.rating || 0,
                totalRatings: listingReviews._count.rating,
            },
        });

        // Update owner average rating
        const ownerReviews = await prisma.review.aggregate({
            where: { revieweeId: listing.ownerId },
            _avg: { rating: true },
            _count: { rating: true },
        });

        await prisma.user.update({
            where: { id: listing.ownerId },
            data: {
                averageRating: ownerReviews._avg.rating || 0,
                totalRatings: ownerReviews._count.rating,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Review submitted',
            data: { review },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get reviews for a listing
 */
export const getListingReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { listingId } = req.params;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            prisma.review.findMany({
                where: { listingId },
                include: {
                    reviewer: {
                        select: { id: true, firstName: true, lastName: true, avatar: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.review.count({ where: { listingId } }),
        ]);

        // Get rating distribution
        const ratingDistribution = await prisma.review.groupBy({
            by: ['rating'],
            where: { listingId },
            _count: { rating: true },
        });

        res.json({
            success: true,
            data: {
                reviews,
                ratingDistribution: ratingDistribution.reduce(
                    (acc, item) => ({ ...acc, [item.rating]: item._count.rating }),
                    { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
                ),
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
 * Get reviews for a user
 */
export const getUserReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId } = req.params;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        const [reviews, total] = await Promise.all([
            prisma.review.findMany({
                where: { revieweeId: userId },
                include: {
                    reviewer: {
                        select: { id: true, firstName: true, lastName: true, avatar: true },
                    },
                    listing: {
                        select: { id: true, title: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.review.count({ where: { revieweeId: userId } }),
        ]);

        res.json({
            success: true,
            data: {
                reviews,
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
