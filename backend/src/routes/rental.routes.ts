import { Router } from 'express';
import {
    createRental,
    getRental,
    getUserRentals,
    updateRentalStatus,
    cancelRental
} from '../controllers/rental.controller';
import { authenticate } from '../middleware/auth';
import { validateCreateRental } from '../validators/rental.validator';

const router = Router();

// All routes are protected
router.use(authenticate);

router.post('/', validateCreateRental, createRental);
router.get('/', getUserRentals);
router.get('/:id', getRental);
router.patch('/:id/status', updateRentalStatus);
router.post('/:id/cancel', cancelRental);

export default router;
