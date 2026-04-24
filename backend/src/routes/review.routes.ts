import { Router } from 'express';
import { createReview, createListingReview, getListingReviews, getUserReviews } from '../controllers/review.controller';
import { authenticate } from '../middleware/auth';
import { validateCreateReview } from '../validators/review.validator';

const router = Router();

// Public routes
router.get('/listing/:listingId', getListingReviews);
router.get('/user/:userId', getUserReviews);

// Protected routes
router.post('/', authenticate, validateCreateReview, createReview);
router.post('/listing', authenticate, createListingReview);

export default router;
