import mongoose from 'mongoose';
import { Request, Response } from 'express';
import { OrderModel } from '../models/order.model';
import { ReviewModel } from '../models/review.model';
import { ProductModel } from '../models/product.model';

const getUserId = (req: Request) => req.user?.sub;
const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/macbook/g, 'mac book')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const resolveReviewProductSlug = async (item: any) => {
  if (item.slug && (await ProductModel.exists({ slug: item.slug }))) return item.slug;

  const normalizedName = normalizeText(String(item.name ?? ''));
  const products = await ProductModel.find({ active: true }).select('name slug').lean();
  const exact = products.find((product) => normalizeText(product.name) === normalizedName);
  if (exact) return exact.slug;

  const itemWords = normalizedName.split(' ').filter((word) => word.length > 2 && word !== 'book');
  const matched = products.find((product) => {
    const productText = normalizeText(`${product.name} ${product.slug}`);
    return itemWords.length > 0 && itemWords.every((word) => productText.includes(word));
  });

  return matched?.slug ?? item.slug;
};

const mapReview = (review: any) => ({
  id: String(review._id),
  product: String(review.product),
  order: String(review.order),
  rating: review.rating,
  content: review.content,
  createdAt: review.createdAt,
  customerName: review.user?.displayName || review.user?.email || 'Khách hàng'
});

export const createReview = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  const { productId, rating, content } = req.body ?? {};
  const orderId = req.body?.orderId ?? req.params.orderId ?? req.params.id;
  const numericRating = Number(rating);
  const reviewContent = typeof content === 'string' ? content.trim() : '';

  if (!productId || !orderId) return res.status(400).json({ message: 'productId and orderId are required' });
  if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5' });
  if (reviewContent.length < 5) return res.status(400).json({ message: 'Review content must be at least 5 characters' });

  const order = await OrderModel.findOne({ _id: orderId, user: userId, status: 'paid' }).lean();
  if (!order) return res.status(403).json({ message: 'You can only review paid orders' });

  const purchasedItem = order.items.find((item: any) => String(item.product) === String(productId));
  if (!purchasedItem) return res.status(403).json({ message: 'This product was not purchased in the selected order' });

  try {
    const productSlug = await resolveReviewProductSlug(purchasedItem);
    const review = await ReviewModel.findOneAndUpdate(
      { user: userId, product: productId, order: orderId },
      { rating: numericRating, content: reviewContent, productSlug, productName: purchasedItem.name },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate('user', 'email displayName').lean();

    return res.status(201).json(mapReview(review));
  } catch (error) {
    return res.status(400).json({ message: error instanceof Error ? error.message : 'Invalid review payload' });
  }
};

export const getProductReviews = async (req: Request, res: Response) => {
  const productId = String(req.params.productId);
  const productFilters: Record<string, unknown>[] = [{ productSlug: productId }];
  if (mongoose.Types.ObjectId.isValid(productId)) {
    productFilters.push({ product: productId });
  }

  const reviews = await ReviewModel.find({ $or: productFilters })
    .populate('user', 'email displayName')
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return res.json({ items: reviews.map(mapReview) });
};










