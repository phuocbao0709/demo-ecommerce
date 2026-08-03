import { http } from '@/shared/api/http';

export const reviewApi = {
  create: (payload: { productId: string; orderId: string; rating: number; content: string }) =>
    http.post(`/api/orders/${payload.orderId}/reviews`, {
      productId: payload.productId,
      rating: payload.rating,
      content: payload.content
    }),
  listByProduct: (productId: string) => http.get(`/api/reviews/products/${productId}`)
};
