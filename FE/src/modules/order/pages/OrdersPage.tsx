import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../api/order.api';

type OrderItem = {
  product: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  subtotal: number;
};

type Order = {
  id: string;
  orderCode: string;
  stripeSessionId: string;
  status: 'paid' | 'pending' | 'cancelled';
  total: number;
  currency: string;
  customerEmail?: string;
  createdAt: string;
  itemCount: number;
  items: OrderItem[];
};

const formatPrice = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)} đ`;

export const OrdersPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        const response = await orderApi.mine();
        setOrders((response.data?.items ?? []) as Order[]);
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, []);


  const handleCancelOrder = async (order: Order) => {
    if (order.status === 'cancelled' || cancellingId) return;
    const confirmed = window.confirm('Bạn chắc chắn muốn hủy đơn hàng này?');
    if (!confirmed) return;

    setCancellingId(order.id);
    try {
      const response = await orderApi.cancel(order.id);
      const cancelledOrder = response.data as Order;
      setOrders((current) => current.map((item) => (item.id === order.id ? cancelledOrder : item)));
    } finally {
      setCancellingId(null);
    }
  };
  if (loading) {
    return <main className="mx-auto max-w-6xl px-4 py-10">Loading...</main>;
  }

  return (
    <main className="min-h-screen bg-[#f7f9fb] py-8">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-secondary">Đơn hàng</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-primary">Đơn hàng của tôi</h1>
          </div>
          <Link to="/categories" className="text-sm font-semibold text-secondary hover:underline">
            Tiếp tục mua sắm
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-3xl border bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-semibold text-primary">Chưa có đơn hàng nào</p>
            <p className="mt-2 text-sm text-slate-500">Khi thanh toán Stripe thành công, đơn hàng sẽ xuất hiện ở đây.</p>
            <Link to="/categories" className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-secondary">
              Mua sắm ngay
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article key={order.id} className="rounded-3xl border bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
                      <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">{order.status}</span>
                      <span className="rounded-full bg-primary px-3 py-1 font-medium text-white">#{order.orderCode}</span>
                      <span>{new Date(order.createdAt).toLocaleString('vi-VN')}</span>
                    </div>
                    <h2 className="mt-3 text-xl font-semibold text-primary">{order.itemCount} sản phẩm</h2>
                    <p className="mt-1 text-sm text-slate-500">{order.customerEmail ?? 'Khách hàng ẩn danh'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Tổng tiền</p>
                    <p className="mt-1 text-2xl font-bold text-primary">{formatPrice(order.total)}</p>
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <Link to={`/orders/${order.id}`} className="inline-flex rounded-xl border px-4 py-2 text-sm font-semibold text-primary hover:bg-slate-50">
                        Xem chi tiết
                      </Link>
                      {order.status !== 'cancelled' ? (
                        <button type="button" onClick={() => handleCancelOrder(order)} disabled={cancellingId === order.id} className="inline-flex rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60">
                          {cancellingId === order.id ? 'Đang hủy...' : 'Hủy đơn'}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {order.items.map((item) => (
                    <Link key={`${order.id}-${item.product}`} to={`/products/${item.slug}`} className="flex gap-3 rounded-2xl bg-slate-50 p-3 transition hover:bg-slate-100">
                      <img src={item.image} alt={item.name} className="h-16 w-16 rounded-xl object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 font-medium text-primary">{item.name}</p>
                        <p className="text-xs text-slate-500">
                          {item.quantity} x {formatPrice(item.price)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};

