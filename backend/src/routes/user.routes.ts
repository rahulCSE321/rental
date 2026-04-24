import { Router } from 'express';
import {
    getProfile,
    updateProfile,
    getUserListings,
    getUserRentals,
    getFavorites,
    addFavorite,
    removeFavorite,
    followUser,
    unfollowUser,
    deleteAccount
} from '../controllers/user.controller';
import { authenticate, optionalAuth } from '../middleware/auth';

const router = Router();

// Protected routes (must be BEFORE /:id to avoid conflict)
router.put('/profile', authenticate, updateProfile);
router.delete('/me/account', authenticate, deleteAccount);
router.get('/me/rentals', authenticate, getUserRentals);
// Follow routes
router.post('/:id/follow', authenticate, followUser);
router.delete('/:id/follow', authenticate, unfollowUser);
router.get('/me/favorites', authenticate, getFavorites);
router.post('/favorites/:listingId', authenticate, addFavorite);
router.delete('/favorites/:listingId', authenticate, removeFavorite);

// Public routes with optional auth (/:id wildcard MUST be last)
router.get('/:id', optionalAuth, getProfile);
router.get('/:id/listings', getUserListings);

export default router;
