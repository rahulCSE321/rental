import { Router } from 'express';
import { uploadImage, uploadMultipleImages } from '../controllers/upload.controller';
import { authenticate } from '../middleware/auth';
import multer from 'multer';

const router = Router();

// Configure multer for memory storage
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'));
        }
    },
});

// Single image upload is public (needed for signup aadhaar upload)
router.post('/image', upload.single('image'), uploadImage);

// Multiple image upload is protected
router.post('/images', authenticate, upload.array('images', 10), uploadMultipleImages);

export default router;
