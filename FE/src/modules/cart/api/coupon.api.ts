import { http } from '@/shared/api/http';

export interface CouponValidateResponse {
  code: string;
  discountPercent: number;
  message: string;
}

export const couponApi = {
  validate: (code: string) =>
    http.post<CouponValidateResponse>('/api/coupons/validate', { code })
};
