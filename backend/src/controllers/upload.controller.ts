import { Request, Response, NextFunction } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import { BadRequestError } from '../middleware/errorHandler';

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload buffer to Cloudinary and return the secure URL
 */
const uploadToCloudinary = (buffer: Buffer, folder: string): Promise<{ url: string; publicId: string }> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: `rental-marketplace/${folder}`,
                resource_type: 'image',
                transformation: [
                    { width: 1200, height: 1200, crop: 'limit' },
                    { quality: 'auto' },
                    { fetch_format: 'auto' },
                ],
            },
            (error, result) => {
                if (error) {
                    reject(error);
                } else if (result) {
                    resolve({ url: result.secure_url, publicId: result.public_id });
                } else {
                    reject(new Error('Upload failed: no result'));
                }
            }
        );
        stream.end(buffer);
    });
};

/**
 * Upload a single image
 */
export const uploadImage = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.file) {
            throw BadRequestError('No file uploaded');
        }

        const { url, publicId } = await uploadToCloudinary(req.file.buffer, 'listings');

        res.json({
            success: true,
            data: { url, publicId },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Upload multiple images
 */
export const uploadMultipleImages = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const files = req.files as Express.Multer.File[];

        if (!files || files.length === 0) {
            throw BadRequestError('No files uploaded');
        }

        const uploadPromises = files.map((file) => uploadToCloudinary(file.buffer, 'listings'));
        const results = await Promise.all(uploadPromises);

        res.json({
            success: true,
            data: {
                images: results.map((r) => ({ url: r.url, publicId: r.publicId })),
            },
        });
    } catch (error) {
        next(error);
    }
};
