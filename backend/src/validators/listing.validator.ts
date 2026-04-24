import { body } from 'express-validator';
import { validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../middleware/errorHandler';

const validate = (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const errorMessages = errors.array().map((e) => e.msg).join(', ');
        throw ValidationError(errorMessages);
    }
    next();
};

export const validateCreateListing = [
    body('title')
        .trim()
        .notEmpty()
        .withMessage('Title is required')
        .isLength({ min: 5, max: 100 })
        .withMessage('Title must be between 5 and 100 characters'),
    body('description')
        .trim()
        .notEmpty()
        .withMessage('Description is required')
        .isLength({ min: 20, max: 2000 })
        .withMessage('Description must be between 20 and 2000 characters'),
    body('categoryId')
        .notEmpty()
        .withMessage('Category is required')
        .isUUID()
        .withMessage('Invalid category ID'),
    body('pricePerDay')
        .notEmpty()
        .withMessage('Daily price is required')
        .isFloat({ min: 0.01 })
        .withMessage('Price must be greater than 0'),
    body('pricePerHour')
        .optional()
        .isFloat({ min: 0.01 })
        .withMessage('Hourly price must be greater than 0'),
    body('pricePerWeek')
        .optional()
        .isFloat({ min: 0.01 })
        .withMessage('Weekly price must be greater than 0'),
    body('pricePerMonth')
        .optional()
        .isFloat({ min: 0.01 })
        .withMessage('Monthly price must be greater than 0'),
    body('securityDeposit')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Security deposit must be 0 or greater'),
    body('condition')
        .optional()
        .isIn(['NEW', 'LIKE_NEW', 'EXCELLENT', 'GOOD', 'FAIR'])
        .withMessage('Invalid condition'),
    body('brand')
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Brand must be between 2 and 100 characters'),
    body('images')
        .optional()
        .isArray()
        .withMessage('Images must be an array'),
    validate,
];

export const validateUpdateListing = [
    body('title')
        .optional()
        .trim()
        .isLength({ min: 5, max: 100 })
        .withMessage('Title must be between 5 and 100 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ min: 20, max: 2000 })
        .withMessage('Description must be between 20 and 2000 characters'),
    body('categoryId')
        .optional()
        .isUUID()
        .withMessage('Invalid category ID'),
    body('pricePerDay')
        .optional()
        .isFloat({ min: 0.01 })
        .withMessage('Price must be greater than 0'),
    body('brand')
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Brand must be between 2 and 100 characters'),
    body('status')
        .optional()
        .isIn(['DRAFT', 'ACTIVE', 'PAUSED'])
        .withMessage('Invalid status'),
    validate,
];
