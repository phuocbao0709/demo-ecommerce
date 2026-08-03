import mongoose, { Schema } from 'mongoose';

export interface CartItem {
  product: mongoose.Types.ObjectId;
  quantity: number;
}

export interface CartDocument extends mongoose.Document {
  user: mongoose.Types.ObjectId;
  items: CartItem[];
}

const cartItemSchema = new Schema<CartItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, default: 1 }
  },
  { _id: false }
);

const cartSchema = new Schema<CartDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    items: { type: [cartItemSchema], default: [] }
  },
  { timestamps: true }
);

export const CartModel = mongoose.model<CartDocument>('Cart', cartSchema);