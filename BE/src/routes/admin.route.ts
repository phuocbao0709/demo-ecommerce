import { Router } from 'express';
import { adminGuard } from '../middlewares/auth.middleware';
import { getAdminDashboard, getAdminOrders } from '../controllers/admin.controller';
import { getProductById, listProducts } from '../controllers/product.controller';

export const adminRouter = Router();

adminRouter.use(adminGuard);
adminRouter.get('/dashboard', getAdminDashboard);
adminRouter.get('/orders', getAdminOrders);
adminRouter.get('/products', listProducts);
adminRouter.get('/products/:id', getProductById);
