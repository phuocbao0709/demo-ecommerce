import { Request, Response } from 'express';
import { CouponModel } from '../models/coupon.model';

/** POST /api/coupons/validate — validate coupon code and return discount */
export const validateCoupon = async (req: Request, res: Response) => {
  const code = (req.body?.code as string | undefined)?.trim().toUpperCase();
  if (!code) return res.status(400).json({ message: 'Vui lòng nhập mã giảm giá' });

  const coupon = await CouponModel.findOne({ code, active: true });
  if (!coupon) return res.status(404).json({ message: 'Mã giảm giá không hợp lệ' });
  if (coupon.usedCount >= coupon.maxUses) return res.status(400).json({ message: 'Mã giảm giá đã hết lượt sử dụng' });
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return res.status(400).json({ message: 'Mã giảm giá đã hết hạn' });

  return res.json({ code: coupon.code, discountPercent: coupon.discountPercent, message: `Giảm ${coupon.discountPercent}% cho đơn hàng` });
};

/** POST /api/coupons — admin create coupon */
export const createCoupon = async (req: Request, res: Response) => {
  const { code, discountPercent, maxUses, expiresAt } = req.body as {
    code: string; discountPercent: number; maxUses?: number; expiresAt?: string;
  };
  const coupon = await CouponModel.create({ code, discountPercent, maxUses, expiresAt });
  return res.status(201).json(coupon);
};

/** GET /api/coupons — admin list coupons */
export const listCoupons = async (_req: Request, res: Response) => {
  const coupons = await CouponModel.find().sort({ createdAt: -1 });
  return res.json(coupons);
};

/** DELETE /api/coupons/:id — admin delete coupon */
export const deleteCoupon = async (req: Request, res: Response) => {
  await CouponModel.findByIdAndDelete(req.params.id);
  return res.json({ message: 'Đã xóa mã giảm giá' });
};
