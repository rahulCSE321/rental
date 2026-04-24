import { Router } from 'express';
import {
    getListings,
    getListing,
    createListing,
    updateListing,
    deleteListing,
    searchListings,
    getNearbyListings,
    toggleLike,
    getLikeStatus
} from '../controllers/listing.controller';
import { authenticate, optionalAuth } from '../middleware/auth';
import { validateCreateListing, validateUpdateListing } from '../validators/listing.validator';

const router = Router();

// Public routes
router.get('/', optionalAuth, getListings);
router.get('/search', optionalAuth, searchListings);
router.get('/nearby', optionalAuth, getNearbyListings);
router.get('/:id', optionalAuth, getListing);

// Like routes (protected)
router.post('/:id/like', authenticate, toggleLike);
router.get('/:id/like-status', authenticate, getLikeStatus);

// Protected routes
router.post('/', authenticate, validateCreateListing, createListing);
router.put('/:id', authenticate, validateUpdateListing, updateListing);
router.delete('/:id', authenticate, deleteListing);

export default router;

