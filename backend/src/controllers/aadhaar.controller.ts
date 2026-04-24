import { Request, Response, NextFunction } from 'express';
import { createWorker } from 'tesseract.js';
import { v2 as cloudinary } from 'cloudinary';
import { prisma } from '../config/database';
import { BadRequestError } from '../middleware/errorHandler';

// Configure Cloudinary (reuse existing config)
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload Aadhaar image to Cloudinary
 */
const uploadToCloudinary = (buffer: Buffer): Promise<{ url: string; publicId: string }> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: 'rental-marketplace/aadhaar',
                resource_type: 'image',
                transformation: [
                    { width: 1200, height: 800, crop: 'limit' },
                    { quality: 'auto' },
                ],
            },
            (error, result) => {
                if (error) reject(error);
                else if (result) resolve({ url: result.secure_url, publicId: result.public_id });
                else reject(new Error('Upload failed'));
            }
        );
        stream.end(buffer);
    });
};

/**
 * Extract Aadhaar number from text using regex
 * Aadhaar numbers are 12-digit numbers, often formatted as XXXX XXXX XXXX
 */
const extractAadhaarNumber = (text: string): string | null => {
    // Remove newlines and normalize whitespace
    const normalized = text.replace(/\n/g, ' ').replace(/\s+/g, ' ');

    // Pattern: 4 digits, optional space, 4 digits, optional space, 4 digits
    const aadhaarRegex = /\b(\d{4})\s?(\d{4})\s?(\d{4})\b/g;
    const matches = [];

    let match;
    while ((match = aadhaarRegex.exec(normalized)) !== null) {
        const fullNumber = match[1] + match[2] + match[3];
        // Basic Aadhaar validation: 12 digits, doesn't start with 0 or 1
        if (fullNumber.length === 12 && !fullNumber.startsWith('0') && !fullNumber.startsWith('1')) {
            matches.push(fullNumber);
        }
    }

    return matches.length > 0 ? matches[0] : null;
};

/**
 * Verify Aadhaar card via OCR
 * POST /auth/verify-aadhaar
 */
export const verifyAadhaar = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.file) {
            throw BadRequestError('Please upload an Aadhaar card image');
        }

        // 1. Upload to Cloudinary
        const { url: imageUrl } = await uploadToCloudinary(req.file.buffer);

        // 2. Run OCR on the image
        const worker = await createWorker('eng+hin');
        const { data: { text } } = await worker.recognize(imageUrl);
        await worker.terminate();

        // 3. Extract Aadhaar number
        const aadhaarNumber = extractAadhaarNumber(text);

        if (!aadhaarNumber) {
            // Still save the image URL but mark as unverified
            await prisma.user.update({
                where: { id: req.userId },
                data: {
                    aadhaarImageUrl: imageUrl,
                    aadhaarVerified: false,
                },
            });

            return res.status(400).json({
                success: false,
                message: 'Could not extract a valid Aadhaar number from the image. Please upload a clearer photo of your Aadhaar card.',
            });
        }

        // 4. Store masked number (last 4 digits only for privacy) and mark verified
        const maskedNumber = 'XXXX XXXX ' + aadhaarNumber.slice(-4);

        await prisma.user.update({
            where: { id: req.userId },
            data: {
                aadhaarNumber: maskedNumber,
                aadhaarImageUrl: imageUrl,
                aadhaarVerified: true,
                isVerified: true,
            },
        });

        res.json({
            success: true,
            message: 'Aadhaar verified successfully',
            data: {
                aadhaarNumber: maskedNumber,
                aadhaarVerified: true,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get Aadhaar verification status
 * GET /auth/aadhaar-status
 */
export const getAadhaarStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.userId },
            select: {
                aadhaarNumber: true,
                aadhaarVerified: true,
                isVerified: true,
            },
        });

        res.json({
            success: true,
            data: {
                aadhaarNumber: user?.aadhaarNumber || null,
                aadhaarVerified: user?.aadhaarVerified || false,
            },
        });
    } catch (error) {
        next(error);
    }
};
