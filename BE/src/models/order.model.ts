import mongoose, { Schema } from 'mongoose';

export interface OrderItem {
  product: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface OrderDocument extends mongoose.Document {
  user: mongoose.Types.ObjectId;
  orderCode: string;
  stripeSessionId: string;
  status: 'paid' | 'pending' | 'cancelled';
  total: number;
  currency: string;
  items: OrderItem[];
  customerEmail?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<OrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    image: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true }
  },
  { _id: false }
);

const orderSchema = new Schema<OrderDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    orderCode: { type: String, required: true, unique: true, index: true },
    stripeSessionId: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ['paid', 'pending', 'cancelled'], default: 'paid' },
    total: { type: Number, required: true },
    currency: { type: String, default: 'vnd' },
    items: { type: [orderItemSchema], default: [] },
    customerEmail: { type: String }
  },
  { timestamps: true }
);

export const OrderModel = mongoose.model<OrderDocument>('Order', orderSchema);
