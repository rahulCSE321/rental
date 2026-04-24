import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
    statusCode?: number;
    isOperational?: boolean;
}

export const errorHandler = (
    err: AppError,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const statusCode = err.statusCode || 500;
    const isOperational = err.isOperational ?? false;

    // Log error details (in production, use a proper logging service)
    console.error(`[ERROR] ${new Date().toISOString()}`, {
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
        path: req.path,
        method: req.method,
    });

    // Send response
    res.status(statusCode).json({
        success: false,
        message: isOperational ? err.message : 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && {
            stack: err.stack,
            path: req.path,
        }),
    });
};

// Custom error class
export class ApiError extends Error implements AppError {
    statusCode: number;
    isOperational: boolean;

    constructor(statusCode: number, message: string) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

// Common error constructors
export const NotFoundError = (message = 'Resource not found') =>
    new ApiError(404, message);

export const BadRequestError = (message = 'Bad request') =>
    new ApiError(400, message);

export const UnauthorizedError = (message = 'Unauthorized') =>
    new ApiError(401, message);

export const ForbiddenError = (message = 'Forbidden') =>
    new ApiError(403, message);

export const ConflictError = (message = 'Conflict') =>
    new ApiError(409, message);

export const ValidationError = (message = 'Validation failed') =>
    new ApiError(422, message);
