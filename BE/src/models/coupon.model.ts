import mongoose, { Schema } from 'mongoose';

export interface CouponDocument extends mongoose.Document {
  code: string;
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  expiresAt?: Date;
  active: boolean;
}

const couponSchema = new Schema<CouponDocument>({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  discountPercent: { type: Number, required: true, min: 1, max: 100 },
  maxUses: { type: Number, default: 9999 },
  usedCount: { type: Number, default: 0 },
  expiresAt: { type: Date },
  active: { type: Boolean, default: true }
}, { timestamps: true });

export const CouponModel = mongoose.model<CouponDocument>('Coupon', couponSchema);
