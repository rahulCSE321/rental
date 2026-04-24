import { Router } from 'express';
import { getCategories, getCategory, getCategoryListings } from '../controllers/category.controller';

const router = Router();

// All routes are public
router.get('/', getCategories);
router.get('/:id', getCategory);
router.get('/:id/listings', getCategoryListings);

export default router;
