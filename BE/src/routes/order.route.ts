import { Router } from 'express';
import { authGuard } from '../middlewares/auth.middleware';
import { cancelOrder, getOrderById, getMyOrders } from '../controllers/order.controller';
import { createReview } from '../controllers/review.controller';

export const orderRouter = Router();

orderRouter.get('/mine', authGuard, getMyOrders);
orderRouter.patch('/:id/cancel', authGuard, cancelOrder);
orderRouter.post('/:id/reviews', authGuard, createReview);
orderRouter.get('/:id', authGuard, getOrderById);


