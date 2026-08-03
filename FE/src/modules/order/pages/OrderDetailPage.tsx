import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle, Clock, Loader2, Package,
  ShoppingBag, Star, XCircle
} from 'lucide-react';
import { orderApi } from '../api/order.api';
import { reviewApi } from '@/modules/review/api/review.api';

type OrderItem = {
  product: string; name: string; slug: string;
  image: string; price: number; quantity: number; subtotal: number;
};

type Order = {
  id: string; orderCode: string; stripeSessionId: string;
  status: 'paid' | 'pending' | 'cancelled';
  total: number; currency: string; customerEmail?: string;
  createdAt: string; itemCount: number; items: OrderItem[];
};

const formatPrice = (v: number) =>
  `${new Intl.NumberFormat('vi-VN').format(v)} đ`;

const STATUS_MAP = {
  paid: { label: 'Đã thanh toán', icon: CheckCircle, cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  pending: { label: 'Đang chờ', icon: Clock, cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  cancelled: { label: 'Đã hủy', icon: XCircle, cls: 'bg-destructive/10 text-destructive' },
};

export const OrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [reviewForms, setReviewForms] = useState<Record<string, {
    rating: number; content: string; saving?: boolean; saved?: boolean;
  }>>({});

  useEffect(() => {
    if (!id) { setError('Không tìm thấy đơn hàng'); setLoading(false); return; }
    orderApi.getById(id).then((r) => setOrder(r.data as Order)).catch(() => setError('Không tìm thấy đơn hàng')).finally(() => setLoading(false));
  }, [id]);

  const handleCancelOrder = async () => {
    if (!order || order.status === 'cancelled' || cancelling) return;
    if (!window.confirm('Bạn chắc chắn muốn hủy đơn hàng này?')) return;
    setCancelling(true);
    try { const r = await orderApi.cancel(order.id); setOrder(r.data as Order); }
    finally { setCancelling(false); }
  };

  const updateForm = (productId: string, values: Partial<{ rating: number; content: string; saving: boolean; saved: boolean }>) =>
    setReviewForms((cur) => ({ ...cur, [productId]: { ...(cur[productId] ?? { rating: 5, content: '' }), ...values } }));

  const submitReview = async (item: OrderItem) => {
    if (!order) return;
    const form = reviewForms[item.product] ?? { rating: 5, content: '' };
    updateForm(item.product, { saving: true });
    try {
      await reviewApi.create({ productId: item.product, orderId: order.id, rating: form.rating, content: form.content });
      updateForm(item.product, { saving: false, saved: true });
    } finally { updateForm(item.product, { saving: false }); }
  };

  if (loading) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2 className="size-8 animate-spin text-primary" />
    </div>
  );

  if (error || !order) return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
      <Package className="size-14 text-muted-foreground/30" />
      <div className="text-center">
        <p className="text-lg font-bold text-foreground">{error ?? 'Không tìm thấy đơn hàng'}</p>
        <Link to="/orders" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft className="size-4" />Quay lại đơn hàng
        </Link>
      </div>
    </div>
  );

  const statusInfo = STATUS_MAP[order.status];
  const StatusIcon = statusInfo.icon;

  return (
    <main className="min-h-screen bg-[#f7f9fb] py-8 dark:bg-background">
      <div className="mx-auto max-w-6xl px-4">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-secondary">Chi tiết đơn hàng</p>
            <h1 className="mt-2 text-4xl font-black tracking-tight text-primary">#{order.orderCode}</h1>
            <p className="mt-1.5 flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="size-3.5" />
              {new Date(order.createdAt).toLocaleString('vi-VN')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold ${statusInfo.cls}`}>
              <StatusIcon className="size-4" />{statusInfo.label}
            </span>
            {order.status !== 'cancelled' && (
              <button type="button" onClick={handleCancelOrder} disabled={cancelling}
                className="rounded-xl border border-destructive/30 px-4 py-2 text-sm font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-50">
                {cancelling ? 'Đang hủy...' : 'Hủy đơn'}
              </button>
            )}
            <Link to="/orders" className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
              <ArrowLeft className="size-4" />Danh sách đơn
            </Link>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
          {/* Items */}
          <section className="space-y-4">
            {order.items.map((item) => {
              const form = reviewForms[item.product] ?? { rating: 5, content: '' };
              return (
                <article key={item.product} className="overflow-hidden rounded-3xl border border-border bg-white shadow-sm dark:bg-card">
                  {/* Product info */}
                  <div className="flex gap-4 p-5">
                    <Link to={`/products/${item.slug}`}>
                      <img src={item.image} alt={item.name} className="size-24 rounded-2xl object-cover transition hover:opacity-90" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/products/${item.slug}`} className="font-semibold text-primary hover:underline">
                        {item.name}
                      </Link>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {item.quantity} x {formatPrice(item.price)}
                      </p>
                      <p className="mt-2 font-bold text-primary">{formatPrice(item.subtotal)}</p>
                    </div>
                  </div>

                  {/* Review section */}
                  {order.status === 'paid' && (
                    <div className="border-t border-border bg-muted/30 p-5">
                      {form.saved ? (
                        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600">
                          <CheckCircle className="size-4" />Đã gửi đánh giá. Cảm ơn bạn!
                        </div>
                      ) : (
                        <>
                          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Đánh giá sản phẩm</p>
                          {/* Stars */}
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <button key={i} type="button" onClick={() => updateForm(item.product, { rating: i + 1, saved: false })}
                                className="transition hover:scale-110 active:scale-95">
                                <Star className={`size-6 ${i < form.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`} />
                              </button>
                            ))}
                            <span className="ml-2 text-sm font-semibold text-muted-foreground">{form.rating}/5</span>
                          </div>
                          {/* Content */}
                          <textarea
                            value={form.content}
                            onChange={(e) => updateForm(item.product, { content: e.target.value, saved: false })}
                            placeholder="Viết cảm nhận của bạn về sản phẩm (ít nhất 5 ký tự)..."
                            rows={3}
                            className="mt-3 w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                          />
                          <div className="mt-3 flex justify-end">
                            <button type="button" onClick={() => submitReview(item)}
                              disabled={form.saving || form.content.trim().length < 5}
                              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                              {form.saving ? <Loader2 className="size-4 animate-spin" /> : <Star className="size-4" />}
                              {form.saving ? 'Đang gửi...' : 'Gửi đánh giá'}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>

          {/* Order summary sidebar */}
          <aside className="h-fit rounded-3xl border border-border bg-white p-6 shadow-sm dark:bg-card">
            <p className="mb-4 text-xs font-bold uppercase tracking-widest text-secondary">Thông tin đơn</p>
            <div className="space-y-4 text-sm">
              {[
                { label: 'Mã đơn', value: `#${order.orderCode}` },
                { label: 'Email', value: order.customerEmail ?? 'N/A' },
                { label: 'Số sản phẩm', value: order.itemCount },
                { label: 'Ngày đặt', value: new Date(order.createdAt).toLocaleDateString('vi-VN') },
              ].map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="text-right font-semibold text-foreground">{row.value}</span>
                </div>
              ))}
              <div className="border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">Tổng cộng</span>
                  <span className="text-xl font-black text-primary">{formatPrice(order.total)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <Link to="/orders" className="flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-semibold text-foreground transition hover:bg-muted">
                <ShoppingBag className="size-4" />Tất cả đơn hàng
              </Link>
              <Link to="/categories" className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:opacity-90">
                Tiếp tục mua sắm
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
