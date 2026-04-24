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

export const validateCreateReview = [
    body('rentalId')
        .notEmpty()
        .withMessage('Rental ID is required')
        .isUUID()
        .withMessage('Invalid rental ID'),
    body('rating')
        .notEmpty()
        .withMessage('Rating is required')
        .isInt({ min: 1, max: 5 })
        .withMessage('Rating must be between 1 and 5'),
    body('comment')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Comment must be less than 1000 characters'),
    validate,
];
