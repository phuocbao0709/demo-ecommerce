import { http } from '@/shared/api/http';

export const adminApi = {
  getDashboard: () => http.get('/api/admin/dashboard'),
  getOrders: () => http.get('/api/admin/orders'),
  cancelOrder: (id: string) => http.patch(`/api/admin/orders/${id}/cancel`)
};

