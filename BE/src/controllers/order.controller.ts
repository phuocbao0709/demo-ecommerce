import { Request, Response } from 'express';
import { OrderModel } from '../models/order.model';

const getUserId = (req: Request) => req.user?.sub;

const mapOrder = (order: any) => ({
  id: order._id,
  orderCode: order.orderCode,
  stripeSessionId: order.stripeSessionId,
  status: order.status,
  total: order.total,
  currency: order.currency,
  customerEmail: order.customerEmail,
  createdAt: order.createdAt,
  itemCount: order.items.reduce((sum: number, item: any) => sum + item.quantity, 0),
  items: order.items
});

export const getMyOrders = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  const orders = await OrderModel.find({ user: userId }).sort({ createdAt: -1 }).lean();
  return res.json({ items: orders.map(mapOrder) });
};

export const getOrderById = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  const order = await OrderModel.findOne({ _id: req.params.id, user: userId }).lean();
  if (!order) return res.status(404).json({ message: 'Order not found' });

  return res.json(mapOrder(order));
};
export const cancelOrder = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  const order = await OrderModel.findOne({ _id: req.params.id, user: userId });
  if (!order) return res.status(404).json({ message: 'Order not found' });

  if (order.status === 'cancelled') {
    return res.status(400).json({ message: 'Order has already been cancelled' });
  }

  order.status = 'cancelled';
  await order.save();

  return res.json(mapOrder(order.toObject()));
};

