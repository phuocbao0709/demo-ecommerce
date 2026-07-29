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
  const last30Days = new Date(now);
  last30Days.setDate(now.getDate() - 29);
  last30Days.setHours(0, 0, 0, 0);

  const [productStats, bannerStats, usersTotal, newUsers, orderStatsRaw, orderChartRaw, orders, topProductsRaw] = await Promise.all([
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
      { $match: { createdAt: { $gte: last30Days } } },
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
    OrderModel.aggregate([
      { $match: { createdAt: { $gte: last30Days } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Ho_Chi_Minh' } },
          orderCount: { $sum: 1 },
          revenue: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$total', 0] } }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    OrderModel.find({ createdAt: { $gte: last30Days } }).populate('user', 'email displayName').sort({ createdAt: -1 }).limit(8).lean(),
    OrderModel.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: last30Days } } },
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
  const chartByDate = new Map(orderChartRaw.map((item) => [item._id, item]));
  const orderChart = Array.from({ length: 30 }).map((_, index) => {
    const date = new Date(last30Days);
    date.setDate(last30Days.getDate() + index + 1);
    const key = date.toISOString().slice(0, 10);
    const item = chartByDate.get(key);

    return {
      date: key,
      label: new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(date),
      orderCount: item?.orderCount ?? 0,
      revenue: item?.revenue ?? 0
    };
  });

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
    orderChart,
    recentOrders: orders.map(mapOrder),
    topProducts: topProductsRaw.map((item) => ({
      id: String(item._id),
      name: item.name,
      image: item.image,
      orderCount: item.orderCount,
      revenue: item.revenue
    })),
    flashSaleCount: await ProductModel.countDocuments({ active: true, isFlashSale: true }),
    categories: await ProductModel.distinct('category', { active: true })
  });
};

export const getAdminOrders = async (_req: Request, res: Response) => {
  const orders = await OrderModel.find().populate('user', 'email displayName').sort({ createdAt: -1 }).limit(50).lean();
  return res.json({ items: orders.map(mapOrder) });
};
export const cancelAdminOrder = async (req: Request, res: Response) => {
  const order = await OrderModel.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });

  if (order.status === 'cancelled') {
    return res.status(400).json({ message: 'Order has already been cancelled' });
  }

  order.status = 'cancelled';
  await order.save();
  await order.populate('user', 'email displayName');

  return res.json(mapOrder(order.toObject()));
};
