import { http } from '@/shared/api/http';

export const cartApi = {
  get: () => http.get('/api/cart'),
  addItem: (payload: { productId: string; quantity?: number }) => http.post('/api/cart/items', payload),
  updateItem: (productId: string, payload: { quantity: number }) => http.patch(`/api/cart/items/${productId}`, payload),
  removeItem: (productId: string) => http.delete(`/api/cart/items/${productId}`),
  createStripeCheckout: () =>
    http.post('/api/cart/checkout/stripe', {
      successUrl: `${window.location.origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${window.location.origin}/checkout/cancel`
    }),
  confirmStripeCheckout: (sessionId: string) => http.post('/api/cart/checkout/stripe/confirm', { sessionId })
};