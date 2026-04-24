import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { NotFoundError } from '../middleware/errorHandler';

/**
 * Get all categories
 */
export const getCategories = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const categories = await prisma.category.findMany({
            where: { parentId: null }, // Top-level categories
            include: {
                children: {
                    include: {
                        _count: { select: { listings: { where: { status: 'ACTIVE' } } } },
                    },
                },
                _count: { select: { listings: { where: { status: 'ACTIVE' } } } },
            },
            orderBy: { name: 'asc' },
        });

        res.json({
            success: true,
            data: { categories },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get single category by ID or slug
 */
export const getCategory = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const category = await prisma.category.findFirst({
            where: {
                OR: [{ id }, { slug: id }],
            },
            include: {
                parent: true,
                children: {
                    include: {
                        _count: { select: { listings: { where: { status: 'ACTIVE' } } } },
                    },
                },
                _count: { select: { listings: { where: { status: 'ACTIVE' } } } },
            },
        });

        if (!category) {
            throw NotFoundError('Category not found');
        }

        res.json({
            success: true,
            data: { category },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get listings in a category
 */
export const getCategoryListings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const skip = (page - 1) * limit;

        // Find category
        const category = await prisma.category.findFirst({
            where: {
                OR: [{ id }, { slug: id }],
            },
            include: { children: { select: { id: true } } },
        });

        if (!category) {
            throw NotFoundError('Category not found');
        }

        // Include child category IDs
        const categoryIds = [category.id, ...category.children.map((c) => c.id)];

        const [listings, total] = await Promise.all([
            prisma.listing.findMany({
                where: {
                    categoryId: { in: categoryIds },
                    status: 'ACTIVE',
                    isAvailable: true,
                },
                include: {
                    images: { where: { isPrimary: true }, take: 1 },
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
                    categoryId: { in: categoryIds },
                    status: 'ACTIVE',
                    isAvailable: true,
                },
            }),
        ]);

        res.json({
            success: true,
            data: {
                category: { id: category.id, name: category.name, slug: category.slug },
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
