import { Router } from 'express';
import { getAllUsers, approveUser, rejectUser } from '../controllers/admin.controller';

const router = Router();

// Get all users (with optional ?status=PENDING_VERIFICATION filter)
router.get('/users', getAllUsers);

// Approve a user
router.put('/users/:id/approve', approveUser);

// Reject a user
router.put('/users/:id/reject', rejectUser);

export default router;
