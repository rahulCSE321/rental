import { Router } from 'express';
import { register, login, refreshToken, logout, getMe } from '../controllers/auth.controller';
import { forgotPassword, verifyOTP, resetPassword, resendOTP } from '../controllers/password.controller';
import { verifyAadhaar, getAadhaarStatus } from '../controllers/aadhaar.controller';
import { authenticate } from '../middleware/auth';
import { validateRegister, validateLogin } from '../validators/auth.validator';
import multer from 'multer';

const router = Router();

// Multer config for aadhaar uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) cb(null, true);
        else cb(new Error('Only image files are allowed'));
    },
});

// Public routes
router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.post('/refresh', refreshToken);

// Password reset routes (public)
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp', verifyOTP);
router.post('/reset-password', resetPassword);
router.post('/resend-otp', resendOTP);

// Protected routes
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);

// Aadhaar verification routes
router.post('/verify-aadhaar', authenticate, upload.single('aadhaarImage'), verifyAadhaar);
router.get('/aadhaar-status', authenticate, getAadhaarStatus);

export default router;

