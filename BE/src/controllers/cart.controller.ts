import crypto from 'crypto';
import { Request, Response } from 'express';
import { CartModel } from '../models/cart.model';
import { OrderModel, type OrderItem } from '../models/order.model';
import { ProductModel } from '../models/product.model';
import { env } from '../config/env';

const stripeApiBase = 'https://api.stripe.com/v1';
const stripeCurrency = 'usd';

const toProductDto = (product: any) => ({
  id: product._id,
  name: product.name,
  slug: product.slug,
  description: product.description,
  price: product.price,
  compareAtPrice: product.compareAtPrice,
  discountPercent: product.discountPercent,
  image: product.images?.[0] ?? '',
  category: product.category,
  brand: product.brand,
  rating: product.rating,
  reviewCount: product.reviewCount,
  stock: product.stock,
  isNew: product.isNewProduct
});

const getUserId = (req: Request) => req.user?.sub;

const formatOrderCode = () => `ORD-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
const getStripeAuthHeader = () => `Basic ${Buffer.from(`${env.stripeSecretKey}:`).toString('base64')}`;
const toStripeUnitAmount = (price: unknown) => Math.max(50, Math.round(Number(price) * 100));

const getCartResponse = async (userId: string) => {
  const cart = await CartModel.findOne({ user: userId }).lean();
  const items = cart?.items ?? [];
  const productIds = items.map((item) => item.product);
  const products = await ProductModel.find({ _id: { $in: productIds } }).lean();
  const productsById = new Map(products.map((product) => [String(product._id), product]));
  return {
    id: cart?._id ?? null,
    items: items.map((item: any) => {
      const product = productsById.get(String(item.product));
      return {
        product: product ? toProductDto(product) : null,
        quantity: item.quantity,
        subtotal: product ? product.price * item.quantity : 0
      };
    }),
    itemCount: items.reduce((sum: number, item: any) => sum + item.quantity, 0),
    total: items.reduce((sum: number, item: any) => {
      const product = productsById.get(String(item.product));
      return sum + (product ? product.price * item.quantity : 0);
    }, 0)
  };
};

const buildOrderFromCart = async (userId: string, sessionId: string, customerEmail?: string) => {
  const cart = await CartModel.findOne({ user: userId }).lean();
  const items = cart?.items ?? [];
  if (items.length === 0) return null;

  const productIds = items.map((item) => item.product);
  const products = await ProductModel.find({ _id: { $in: productIds } }).lean();
  const productsById = new Map(products.map((product) => [String(product._id), product]));

  const orderItems = items.reduce<OrderItem[]>((acc, item: any) => {
    const product = productsById.get(String(item.product));
    if (!product) return acc;

    const subtotal = Number(product.price) * item.quantity;
    acc.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0] ?? '',
      price: Number(product.price),
      quantity: item.quantity,
      subtotal
    });
    return acc;
  }, []);

  const total = orderItems.reduce((sum: number, item) => sum + item.subtotal, 0);

  const existing = await OrderModel.findOne({ stripeSessionId: sessionId });
  if (existing) return existing;

  const order = await OrderModel.create({
    user: userId,
    orderCode: formatOrderCode(),
    stripeSessionId: sessionId,
    status: 'paid',
    total,
    currency: stripeCurrency,
    items: orderItems,
    customerEmail
  });

  await CartModel.updateOne({ user: userId }, { $set: { items: [] } });
  return order;
};

export const getCart = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });
  return res.json(await getCartResponse(userId));
};

export const addToCart = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  const { productId, quantity = 1 } = req.body as { productId?: string; quantity?: number };
  if (!productId) return res.status(400).json({ message: 'productId is required' });

  const product = await ProductModel.findById(productId).lean();
  if (!product || !product.active) return res.status(404).json({ message: 'Product not found' });

  const cart = (await CartModel.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId }, $set: {} },
    { new: true, upsert: true }
  ))!;

  const existing = cart.items.find((item) => String(item.product) === String(productId));
  if (existing) {
    existing.quantity += Math.max(1, Number(quantity));
  } else {
    cart.items.push({ product: product._id, quantity: Math.max(1, Number(quantity)) } as any);
  }

  await cart.save();
  return res.status(200).json(await getCartResponse(userId));
};

export const updateCartItem = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  const { productId } = req.params;
  const quantity = Number(req.body.quantity);
  if (!Number.isFinite(quantity) || quantity < 1) return res.status(400).json({ message: 'quantity must be at least 1' });

  const cart = await CartModel.findOne({ user: userId });
  if (!cart) return res.status(404).json({ message: 'Cart not found' });

  const item = cart.items.find((entry) => String(entry.product) === productId);
  if (!item) return res.status(404).json({ message: 'Item not found' });

  item.quantity = quantity;
  await cart.save();
  return res.json(await getCartResponse(userId));
};

export const removeCartItem = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  const { productId } = req.params;
  const cart = await CartModel.findOne({ user: userId });
  if (!cart) return res.status(404).json({ message: 'Cart not found' });

  cart.items = cart.items.filter((entry) => String(entry.product) !== productId);
  await cart.save();
  return res.json(await getCartResponse(userId));
};

export const createStripeCheckout = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });
  if (!env.stripeSecretKey) return res.status(500).json({ message: 'Stripe is not configured' });

  const cart = await CartModel.findOne({ user: userId }).lean();
  const items = cart?.items ?? [];
  if (items.length === 0) return res.status(400).json({ message: 'Cart is empty' });

  const productIds = items.map((item) => item.product);
  const products = await ProductModel.find({ _id: { $in: productIds } }).lean();
  const productsById = new Map(products.map((product) => [String(product._id), product]));
  const successUrl = typeof req.body?.successUrl === 'string' && req.body.successUrl.trim()
    ? req.body.successUrl.trim()
    : `${env.clientUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = typeof req.body?.cancelUrl === 'string' && req.body.cancelUrl.trim()
    ? req.body.cancelUrl.trim()
    : `${env.clientUrl}/checkout/cancel`;

  const body = new URLSearchParams();
  body.set('mode', 'payment');
  body.set('success_url', successUrl);
  body.set('cancel_url', cancelUrl);
  body.set('client_reference_id', userId);
  body.set('payment_method_types[0]', 'card');

  let lineItemIndex = 0;
  for (const item of items as any[]) {
    const product = productsById.get(String(item.product));
    if (!product) continue;

    body.set(`line_items[${lineItemIndex}][quantity]`, String(item.quantity));
    body.set(`line_items[${lineItemIndex}][price_data][currency]`, stripeCurrency);
    body.set(`line_items[${lineItemIndex}][price_data][product_data][name]`, product.name);
    body.set(`line_items[${lineItemIndex}][price_data][unit_amount]`, String(toStripeUnitAmount(product.price)));
    if (product.description) {
      body.set(`line_items[${lineItemIndex}][price_data][product_data][description]`, product.description);
    }
    if (product.images?.[0]) {
      body.set(`line_items[${lineItemIndex}][price_data][product_data][images][0]`, product.images[0]);
    }
    lineItemIndex += 1;
  }

  if (lineItemIndex === 0) return res.status(400).json({ message: 'No valid items in cart' });

  const response = await fetch(`${stripeApiBase}/checkout/sessions`, {
    method: 'POST',
    headers: {
      Authorization: getStripeAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: body.toString()
  });

  const payload = (await response.json()) as { id?: string; url?: string; error?: { message?: string } };
  if (!response.ok) {
    return res.status(400).json({
      message: payload.error?.message ?? 'Unable to create Stripe checkout session'
    });
  }

  return res.json({
    checkoutUrl: payload.url,
    sessionId: payload.id
  });
};

export const confirmStripeCheckout = async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });
  if (!env.stripeSecretKey) return res.status(500).json({ message: 'Stripe is not configured' });

  const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
  if (!sessionId) return res.status(400).json({ message: 'sessionId is required' });

  const response = await fetch(`${stripeApiBase}/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: {
      Authorization: getStripeAuthHeader()
    }
  });

  const payload = (await response.json()) as {
    id?: string;
    status?: string;
    payment_status?: string;
    client_reference_id?: string;
    customer_details?: { email?: string };
    error?: { message?: string };
  };

  if (!response.ok) {
    return res.status(400).json({
      message: payload.error?.message ?? 'Unable to verify Stripe checkout session'
    });
  }

  if (payload.client_reference_id !== userId) {
    return res.status(403).json({ message: 'This Stripe session does not belong to the current user' });
  }

  if (payload.status !== 'complete' || payload.payment_status !== 'paid') {
    return res.status(400).json({ message: 'Stripe payment is not completed yet' });
  }

  const order = await buildOrderFromCart(userId, sessionId, payload.customer_details?.email);
  if (!order) {
    return res.status(400).json({ message: 'Cart is empty, cannot create order' });
  }

  return res.json({
    id: order._id,
    orderCode: order.orderCode,
    status: order.status
  });
};

const verifyStripeSignature = (rawBody: Buffer | undefined, signatureHeader: string | undefined) => {
  if (!env.stripeWebhookSecret) return false;
  if (!rawBody || !signatureHeader) return false;

  const parts = signatureHeader.split(',').reduce<Record<string, string>>((acc, part) => {
    const [key, value] = part.split('=');
    if (key && value) acc[key.trim()] = value.trim();
    return acc;
  }, {});

  const timestamp = parts.t;
  const expectedSignature = parts.v1;
  if (!timestamp || !expectedSignature) return false;

  const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
  const computedSignature = crypto
    .createHmac('sha256', env.stripeWebhookSecret)
    .update(signedPayload, 'utf8')
    .digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'hex');
  const computedBuffer = Buffer.from(computedSignature, 'hex');
  if (expectedBuffer.length !== computedBuffer.length) return false;

  return crypto.timingSafeEqual(expectedBuffer, computedBuffer);
};

export const handleStripeWebhook = async (req: Request, res: Response) => {
  const signatureHeader = req.header('stripe-signature') ?? req.header('Stripe-Signature') ?? undefined;
  if (!verifyStripeSignature(req.rawBody, signatureHeader)) {
    return res.status(400).json({ message: 'Invalid Stripe signature' });
  }

  const event = req.body as { type?: string; data?: { object?: { client_reference_id?: string; id?: string; customer_details?: { email?: string } } } };
  if (event.type === 'checkout.session.completed') {
    const userId = event.data?.object?.client_reference_id;
    const sessionId = event.data?.object?.id;
    const customerEmail = event.data?.object?.customer_details?.email;
    if (userId && sessionId) {
      await buildOrderFromCart(userId, sessionId, customerEmail);
    }
  }

  return res.status(200).json({ received: true });
};