import { Router } from 'express';
import { authGuard } from '../middlewares/auth.middleware';
import { addToCart, confirmStripeCheckout, createStripeCheckout, getCart, handleStripeWebhook, removeCartItem, updateCartItem } from '../controllers/cart.controller';

export const cartRouter = Router();

cartRouter.post('/webhooks/stripe', handleStripeWebhook);
cartRouter.get('/', authGuard, getCart);
cartRouter.post('/items', authGuard, addToCart);
cartRouter.patch('/items/:productId', authGuard, updateCartItem);
cartRouter.delete('/items/:productId', authGuard, removeCartItem);
cartRouter.post('/checkout/stripe', authGuard, createStripeCheckout);
cartRouter.post('/checkout/stripe/confirm', authGuard, confirmStripeCheckout);
