import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Star } from 'lucide-react';
import { orderApi } from '../api/order.api';
import { reviewApi } from '@/modules/review/api/review.api';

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
  const [cancelling, setCancelling] = useState(false);
  const [reviewForms, setReviewForms] = useState<Record<string, { rating: number; content: string; saving?: boolean; saved?: boolean }>>({});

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


  const handleCancelOrder = async () => {
    if (!order || order.status === 'cancelled' || cancelling) return;
    const confirmed = window.confirm('Bạn chắc chắn muốn hủy đơn hàng này?');
    if (!confirmed) return;

    setCancelling(true);
    try {
      const response = await orderApi.cancel(order.id);
      setOrder(response.data as Order);
    } finally {
      setCancelling(false);
    }
  };

  const updateReviewForm = (productId: string, values: Partial<{ rating: number; content: string; saving: boolean; saved: boolean }>) => {
    setReviewForms((current) => ({
      ...current,
      [productId]: { ...(current[productId] ?? { rating: 5, content: '' }), ...values }
    }));
  };

  const submitReview = async (item: OrderItem) => {
    if (!order) return;
    const form = reviewForms[item.product] ?? { rating: 5, content: '' };
    updateReviewForm(item.product, { saving: true });
    try {
      await reviewApi.create({ productId: item.product, orderId: order.id, rating: form.rating, content: form.content });
      updateReviewForm(item.product, { saving: false, saved: true, content: '' });
    } finally {
      updateReviewForm(item.product, { saving: false });
    }
  };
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
          <div className="flex flex-wrap items-center gap-3">
            {order.status !== 'cancelled' ? (
              <button type="button" onClick={handleCancelOrder} disabled={cancelling} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60">
                {cancelling ? 'Đang hủy...' : 'Hủy đơn hàng'}
              </button>
            ) : null}
            <Link to="/orders" className="text-sm font-semibold text-secondary hover:underline">
              Quay lại đơn hàng
            </Link>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <section className="space-y-4">
            {order.items.map((item) => {
              const reviewForm = reviewForms[item.product] ?? { rating: 5, content: '' };
              return (
                <article key={item.product} className="rounded-3xl border bg-white p-4 shadow-sm transition hover:shadow-md">
                  <Link to={`/products/${item.slug}`} className="flex gap-4">
                    <img src={item.image} alt={item.name} className="h-24 w-24 rounded-2xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-semibold text-primary">{item.name}</h2>
                      <p className="mt-1 text-sm text-slate-500">{item.quantity} x {formatPrice(item.price)}</p>
                      <p className="mt-3 text-sm font-semibold text-primary">Thành tiền: {formatPrice(item.subtotal)}</p>
                    </div>
                  </Link>
                  {order.status === 'paid' ? (
                    <div className="mt-4 border-t pt-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-700">Đánh giá</span>
                        {Array.from({ length: 5 }).map((_, index) => (
                          <button key={index} type="button" onClick={() => updateReviewForm(item.product, { rating: index + 1, saved: false })} className="text-amber-400" aria-label={`${index + 1} sao`}>
                            <Star className={`size-5 ${index < reviewForm.rating ? 'fill-current' : 'fill-none text-slate-300'}`} />
                          </button>
                        ))}
                      </div>
                      <textarea value={reviewForm.content} onChange={(event) => updateReviewForm(item.product, { content: event.target.value, saved: false })} placeholder="Viết cảm nhận của bạn về sản phẩm..." className="mt-3 min-h-24 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-primary" />
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <p className="text-sm text-emerald-600">{reviewForm.saved ? 'Đã gửi đánh giá. Cảm ơn bạn!' : ''}</p>
                        <button type="button" onClick={() => submitReview(item)} disabled={reviewForm.saving || reviewForm.content.trim().length < 5} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
                          {reviewForm.saving ? 'Đang gửi...' : 'Gửi đánh giá'}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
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



