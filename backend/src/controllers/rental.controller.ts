import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { NotFoundError, ForbiddenError, BadRequestError } from '../middleware/errorHandler';
import { notifyRentalRequest } from '../services/notification.service';

/**
 * Create a new rental request
 */
export const createRental = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { listingId, startDate, endDate, message } = req.body;

        // Get listing
        const listing = await prisma.listing.findUnique({
            where: { id: listingId },
        });

        if (!listing) {
            throw NotFoundError('Listing not found');
        }

        if (!listing.isAvailable || listing.status !== 'ACTIVE') {
            throw BadRequestError('Listing is not available');
        }

        if (listing.ownerId === req.userId) {
            throw BadRequestError('You cannot rent your own listing');
        }

        // Calculate pricing
        const start = new Date(startDate);
        const end = new Date(endDate);
        const hours = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60));
        
        if (hours < 1) {
            throw BadRequestError('Rental must be at least 1 hour');
        }

        let basePrice = 0;
        if (hours < 24 && listing.pricePerHour) {
            basePrice = hours * listing.pricePerHour;
        } else {
            const days = Math.ceil(hours / 24) || 1;
            basePrice = days * (listing.pricePerDay || 0);
        }

        const serviceFee = basePrice * 0.1; // 10% service fee
        const totalPrice = basePrice + serviceFee + (listing.securityDeposit || 0);

        // Create rental
        const rental = await prisma.rental.create({
            data: {
                listingId,
                renterId: req.userId!,
                ownerId: listing.ownerId,
                startDate: start,
                endDate: end,
                basePrice,
                serviceFee,
                securityDeposit: listing.securityDeposit || 0,
                totalPrice,
                renterMessage: message,
                status: 'PENDING',
            },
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
        });

        // Send notification to owner
        try {
            const renterName = `${rental.renter.firstName} ${rental.renter.lastName}`;
            await notifyRentalRequest(
                listing.ownerId,
                renterName,
                listing.title,
                rental.id
            );
        } catch (notifError) {
            console.error('Failed to send notification:', notifError);
            // Don't fail the rental if notification fails
        }

        res.status(201).json({
            success: true,
            message: 'Rental request created',
            data: { rental },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get rental by ID
 */
export const getRental = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const rental = await prisma.rental.findUnique({
            where: { id },
            include: {
                listing: {
                    include: {
                        images: true,
                        category: true,
                    },
                },
                renter: {
                    select: { id: true, firstName: true, lastName: true, avatar: true, phone: true },
                },
                owner: {
                    select: { id: true, firstName: true, lastName: true, avatar: true, phone: true },
                },
                payments: true,
                review: true,
            },
        });

        if (!rental) {
            throw NotFoundError('Rental not found');
        }

        // Check access
        if (rental.renterId !== req.userId && rental.ownerId !== req.userId) {
            throw ForbiddenError('Access denied');
        }

        res.json({
            success: true,
            data: { rental },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get user's rentals
 */
export const getUserRentals = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const type = req.query.type as string; // 'renting' | 'lending'
        const status = req.query.status as string;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        const whereClause: any = type === 'lending'
            ? { ownerId: req.userId }
            : { renterId: req.userId };

        if (status) {
            whereClause.status = status;
        }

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
 * Update rental status (owner actions: confirm/reject)
 */
export const updateRentalStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const { status, message } = req.body;

        const rental = await prisma.rental.findUnique({
            where: { id },
        });

        if (!rental) {
            throw NotFoundError('Rental not found');
        }

        // Only owner can confirm/reject
        if (rental.ownerId !== req.userId) {
            throw ForbiddenError('Only the owner can update rental status');
        }

        // Validate status transitions
        const validTransitions: Record<string, string[]> = {
            PENDING: ['CONFIRMED', 'CANCELLED'],
            CONFIRMED: ['ACTIVE', 'CANCELLED'],
            ACTIVE: ['COMPLETED'],
        };

        if (!validTransitions[rental.status]?.includes(status)) {
            throw BadRequestError(`Cannot transition from ${rental.status} to ${status}`);
        }

        const updateData: any = {
            status,
            ownerMessage: message,
        };

        if (status === 'CONFIRMED') {
            updateData.confirmedAt = new Date();
        } else if (status === 'ACTIVE') {
            updateData.startedAt = new Date();
        } else if (status === 'COMPLETED') {
            updateData.completedAt = new Date();
        }

        const updatedRental = await prisma.rental.update({
            where: { id },
            data: updateData,
            include: {
                listing: true,
                renter: {
                    select: { id: true, firstName: true, lastName: true },
                },
            },
        });

        // TODO: Send notification to renter

        res.json({
            success: true,
            message: `Rental ${status.toLowerCase()}`,
            data: { rental: updatedRental },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Cancel rental (by renter or owner)
 */
export const cancelRental = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const rental = await prisma.rental.findUnique({
            where: { id },
        });

        if (!rental) {
            throw NotFoundError('Rental not found');
        }

        // Check access
        if (rental.renterId !== req.userId && rental.ownerId !== req.userId) {
            throw ForbiddenError('Access denied');
        }

        // Can only cancel pending or confirmed rentals
        if (!['PENDING', 'CONFIRMED'].includes(rental.status)) {
            throw BadRequestError(`Cannot cancel rental with status ${rental.status}`);
        }

        const updatedRental = await prisma.rental.update({
            where: { id },
            data: {
                status: 'CANCELLED',
                cancellationReason: reason,
                cancelledAt: new Date(),
            },
        });

        // TODO: Handle refund if payment was made
        // TODO: Send notifications

        res.json({
            success: true,
            message: 'Rental cancelled',
            data: { rental: updatedRental },
        });
    } catch (error) {
        next(error);
    }
};
