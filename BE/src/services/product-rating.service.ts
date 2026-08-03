import { Types } from 'mongoose';
import { OrderModel } from '../models/order.model';

export type PurchaseRating = {
  rating: number;
  reviewCount: number;
  purchaseCount: number;
};

const buildPurchaseRating = (purchaseCount: number): PurchaseRating => {
  if (purchaseCount <= 0) return { rating: 0, reviewCount: 0, purchaseCount: 0 };

  const rating = Math.min(5, 3.8 + Math.log10(purchaseCount + 1) * 0.8);
  return {
    rating: Math.round(rating * 10) / 10,
    reviewCount: purchaseCount,
    purchaseCount
  };
};

export const getPurchaseRatings = async (productIds: unknown[]) => {
  const ids = productIds
    .map((id) => String(id))
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  if (ids.length === 0) return new Map<string, PurchaseRating>();

  const raw = await OrderModel.aggregate([
    { $match: { status: 'paid', 'items.product': { $in: ids } } },
    { $unwind: '$items' },
    { $match: { 'items.product': { $in: ids } } },
    {
      $group: {
        _id: '$items.product',
        purchaseCount: { $sum: '$items.quantity' }
      }
    }
  ]);

  return new Map<string, PurchaseRating>(raw.map((item) => [String(item._id), buildPurchaseRating(Number(item.purchaseCount ?? 0))]));
};

export const getPurchaseRating = async (productId: unknown) => {
  const ratings = await getPurchaseRatings([productId]);
  return ratings.get(String(productId)) ?? buildPurchaseRating(0);
};
