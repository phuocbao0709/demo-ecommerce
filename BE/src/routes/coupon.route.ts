import { Router } from 'express';
import { validateCoupon, createCoupon, listCoupons, deleteCoupon } from '../controllers/coupon.controller';
import { authGuard } from '../middlewares/auth.middleware';

export const couponRouter = Router();

// Public (logged in user) — validate coupon
couponRouter.post('/validate', authGuard, validateCoupon);

// Admin only
couponRouter.get('/', authGuard, listCoupons);
couponRouter.post('/', authGuard, createCoupon);
couponRouter.delete('/:id', authGuard, deleteCoupon);
