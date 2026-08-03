import { Router } from 'express';
import { authGuard } from '../middlewares/auth.middleware';
import { createReview, getProductReviews } from '../controllers/review.controller';

export const reviewRouter = Router();

reviewRouter.get('/products/:productId', getProductReviews);
reviewRouter.post('/', authGuard, createReview);
