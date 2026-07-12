import { Request, Response } from 'express';
import { BannerModel } from '../models/banner.model';
import { OrderModel } from '../models/order.model';
import { ProductModel } from '../models/product.model';
import { UserModel } from '../models/user.model';

const mapOrder = (order: any) => ({
  id: String(order._id),
  orderCode: order.orderCode,
  customerName: order.user?.displayName || order.customerEmail || order.user?.email || 'Unknown customer',
  customerEmail: order.customerEmail || order.user?.email || '',
  createdAt: order.createdAt,
  total: order.total,
  status: order.status,
  itemCount: Array.isArray(order.items) ? order.items.reduce((sum: number, item: any) => sum + Number(item.quantity || 0), 0) : 0
});

const emptyOrderMetrics = {
  totalRevenue: 0,
  paidOrderCount: 0,
  pendingOrderCount: 0,
  cancelledOrderCount: 0
};

export const getAdminDashboard = async (_req: Request, res: Response) => {
  const now = new Date();
  const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [productStats, bannerStats, usersTotal, newUsers, orderStatsRaw, orders, topProductsRaw] = await Promise.all([
    ProductModel.aggregate([
      {
        $group: {
          _id: null,
          productCount: { $sum: 1 },
          activeProductCount: { $sum: { $cond: ['$active', 1, 0] } }
        }
      }
    ]),
    BannerModel.aggregate([
      {
        $group: {
          _id: null,
          bannerCount: { $sum: 1 },
          activeBannerCount: { $sum: { $cond: ['$active', 1, 0] } }
        }
      }
    ]),
    UserModel.countDocuments(),
    UserModel.countDocuments({ createdAt: { $gte: lastWeek } }),
    OrderModel.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$total', 0] } },
          paidOrderCount: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] } },
          pendingOrderCount: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
          cancelledOrderCount: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }
        }
      }
    ]),
    OrderModel.find().populate('user', 'email displayName').sort({ createdAt: -1 }).limit(8).lean(),
    OrderModel.aggregate([
      { $match: { status: 'paid' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          image: { $first: '$items.image' },
          orderCount: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.subtotal' }
        }
      },
      { $sort: { orderCount: -1, revenue: -1 } },
      { $limit: 5 }
    ])
  ]);

  const products = productStats[0] ?? { productCount: 0, activeProductCount: 0 };
  const banners = bannerStats[0] ?? { bannerCount: 0, activeBannerCount: 0 };
  const orderStats = orderStatsRaw[0] ?? emptyOrderMetrics;

  return res.json({
    metrics: {
      productCount: products.productCount,
      activeProductCount: products.activeProductCount,
      bannerCount: banners.bannerCount,
      activeBannerCount: banners.activeBannerCount,
      totalRevenue: orderStats.totalRevenue,
      paidOrderCount: orderStats.paidOrderCount,
      pendingOrderCount: orderStats.pendingOrderCount,
      cancelledOrderCount: orderStats.cancelledOrderCount,
      usersTotal,
      newUsers
    },
    recentOrders: orders.map(mapOrder),
    topProducts: topProductsRaw.map((item) => ({
      id: String(item._id),
      name: item.name,
      image: item.image,
      orderCount: item.orderCount,
      revenue: item.revenue
    }))
  });
};

export const getAdminOrders = async (_req: Request, res: Response) => {
  const orders = await OrderModel.find().populate('user', 'email displayName').sort({ createdAt: -1 }).limit(50).lean();
  return res.json({ items: orders.map(mapOrder) });
};
