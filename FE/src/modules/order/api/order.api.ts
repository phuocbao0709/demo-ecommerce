import { http } from '@/shared/api/http';

export const orderApi = {
  mine: () => http.get('/api/orders/mine'),
  getById: (id: string) => http.get(`/api/orders/${id}`),
  cancel: (id: string) => http.patch(`/api/orders/${id}/cancel`)
};

