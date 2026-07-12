import { Router } from 'express';
import { authGuard } from '../middlewares/auth.middleware';
import { getOrderById, getMyOrders } from '../controllers/order.controller';

export const orderRouter = Router();

orderRouter.get('/mine', authGuard, getMyOrders);
orderRouter.get('/:id', authGuard, getOrderById);
