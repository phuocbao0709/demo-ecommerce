import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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

export const OrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      if (!id) {
        setError('Không tìm thấy đơn hàng');
        setLoading(false);
        return;
      }

      try {
        const response = await orderApi.getById(id);
        setOrder(response.data as Order);
      } catch {
        setError('Không tìm thấy đơn hàng');
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [id]);

  if (loading) {
    return <main className="mx-auto max-w-6xl px-4 py-10">Loading...</main>;
  }

  if (error || !order) {
    return (
      <main className="min-h-screen bg-[#f7f9fb] px-4 py-16">
        <div className="mx-auto max-w-2xl rounded-3xl border bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold text-primary">{error ?? 'Không tìm thấy đơn hàng'}</p>
          <Link to="/orders" className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-secondary">
            Quay lại danh sách đơn
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f9fb] py-8">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-secondary">Chi tiết đơn hàng</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-primary">#{order.orderCode}</h1>
            <p className="mt-2 text-sm text-slate-500">Stripe session: {order.stripeSessionId}</p>
          </div>
          <Link to="/orders" className="text-sm font-semibold text-secondary hover:underline">
            Quay lại đơn hàng
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <section className="space-y-4">
            {order.items.map((item) => (
              <Link key={item.product} to={`/products/${item.slug}`} className="flex gap-4 rounded-3xl border bg-white p-4 shadow-sm transition hover:shadow-md">
                <img src={item.image} alt={item.name} className="h-24 w-24 rounded-2xl object-cover" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold text-primary">{item.name}</h2>
                  <p className="mt-1 text-sm text-slate-500">{item.quantity} x {formatPrice(item.price)}</p>
                  <p className="mt-3 text-sm font-semibold text-primary">Thành tiền: {formatPrice(item.subtotal)}</p>
                </div>
              </Link>
            ))}
          </section>

          <aside className="h-fit rounded-3xl border bg-white p-6 shadow-sm">
            <p className="text-sm uppercase tracking-[0.2em] text-secondary">Thông tin đơn</p>
            <div className="mt-6 space-y-4 text-sm text-slate-600">
              <div className="flex items-center justify-between">
                <span>Trạng thái</span>
                <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">{order.status}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Số lượng</span>
                <span className="font-semibold text-primary">{order.itemCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Tổng tiền</span>
                <span className="font-semibold text-primary">{formatPrice(order.total)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Email</span>
                <span className="text-right font-semibold text-primary">{order.customerEmail ?? 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Ngày tạo</span>
                <span className="text-right font-semibold text-primary">{new Date(order.createdAt).toLocaleString('vi-VN')}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
