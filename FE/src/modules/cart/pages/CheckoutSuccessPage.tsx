import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, Loader2, Package, ShoppingBag, XCircle } from 'lucide-react';
import { cartApi } from '../api/cart.api';

type ConfirmState = 'loading' | 'success' | 'error';

export const CheckoutSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const [state, setState] = useState<ConfirmState>('loading');
  const [message, setMessage] = useState('Đang xác nhận thanh toán và tạo đơn hàng...');
  const [orderCode, setOrderCode] = useState<string | null>(null);
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    let cancelled = false;
    const confirmCheckout = async () => {
      if (!sessionId) {
        setState('error');
        setMessage('Không tìm thấy session thanh toán từ Stripe.');
        return;
      }
      try {
        const response = await cartApi.confirmStripeCheckout(sessionId);
        if (cancelled) return;
        setState('success');
        setOrderCode(response.data?.orderCode ?? null);
        setMessage('Thanh toán đã được xác nhận và đơn hàng của bạn đã được tạo thành công.');
      } catch (error: any) {
        if (cancelled) return;
        setState('error');
        setMessage(error?.response?.data?.message ?? 'Không thể xác nhận thanh toán. Vui lòng thử tải lại sau.');
      }
    };
    void confirmCheckout();
    return () => { cancelled = true; };
  }, [sessionId]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f9fb] px-4 py-16 dark:bg-background">
      <div className="w-full max-w-lg">
        {/* Icon */}
        <div className="mb-8 flex justify-center">
          {state === 'loading' && (
            <div className="flex size-24 items-center justify-center rounded-full bg-primary/10">
              <Loader2 className="size-12 animate-spin text-primary" />
            </div>
          )}
          {state === 'success' && (
            <div className="relative flex size-24 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
              <CheckCircle className="size-14 text-emerald-500" />
              <span className="absolute -right-1 -top-1 flex size-8 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg">
                ✓
              </span>
            </div>
          )}
          {state === 'error' && (
            <div className="flex size-24 items-center justify-center rounded-full bg-destructive/10">
              <XCircle className="size-14 text-destructive" />
            </div>
          )}
        </div>

        {/* Card */}
        <div className="rounded-3xl border border-border bg-white p-8 text-center shadow-xl dark:bg-card">
          <p className="text-xs font-bold uppercase tracking-widest text-secondary">
            {state === 'loading' ? 'Đang xử lý' : state === 'success' ? 'Thanh toán thành công' : 'Có lỗi xảy ra'}
          </p>

          <h1 className="mt-3 text-3xl font-black tracking-tight text-primary">
            {state === 'loading' && 'Đang xác nhận giao dịch...'}
            {state === 'success' && 'Đặt hàng thành công! 🎉'}
            {state === 'error' && 'Xác nhận thất bại'}
          </h1>

          <p className="mt-4 leading-relaxed text-muted-foreground">{message}</p>

          {/* Order code */}
          {orderCode && (
            <div className="mx-auto mt-6 max-w-xs rounded-2xl border border-primary/20 bg-primary/5 px-6 py-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mã đơn hàng</p>
              <p className="mt-1 text-xl font-black tracking-widest text-primary">{orderCode}</p>
            </div>
          )}

          {/* Steps — chỉ hiện khi success */}
          {state === 'success' && (
            <div className="mx-auto mt-8 max-w-sm space-y-3 text-left">
              {[
                { icon: CheckCircle, text: 'Thanh toán được xác nhận', done: true },
                { icon: Package, text: 'Đơn hàng đang được chuẩn bị', done: true },
                { icon: ShoppingBag, text: 'Giao hàng trong 3–5 ngày làm việc', done: false },
              ].map((step) => (
                <div key={step.text} className="flex items-center gap-3">
                  <step.icon className={`size-5 shrink-0 ${step.done ? 'text-emerald-500' : 'text-muted-foreground'}`} />
                  <span className={`text-sm ${step.done ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
                    {step.text}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* CTA buttons */}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {state === 'success' && (
              <>
                <Link to="/orders"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-white shadow-md transition hover:opacity-90">
                  <Package className="size-4" />Xem đơn hàng
                </Link>
                <Link to="/categories"
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-6 py-3 font-semibold text-primary transition hover:bg-muted">
                  <ShoppingBag className="size-4" />Tiếp tục mua sắm
                </Link>
              </>
            )}
            {state === 'error' && (
              <>
                <Link to="/cart"
                  className="inline-flex rounded-xl bg-primary px-6 py-3 font-semibold text-white transition hover:opacity-90">
                  Quay lại giỏ hàng
                </Link>
                <Link to="/"
                  className="inline-flex rounded-xl border border-border px-6 py-3 font-semibold text-primary transition hover:bg-muted">
                  Về trang chủ
                </Link>
              </>
            )}
            {state === 'loading' && (
              <p className="text-sm text-muted-foreground">Vui lòng không đóng trang này...</p>
            )}
          </div>
        </div>

        {/* Footer note */}
        {state === 'success' && (
          <p className="mt-6 text-center text-xs text-muted-foreground">
            Email xác nhận đơn hàng đã được gửi đến địa chỉ của bạn.
          </p>
        )}
      </div>
    </main>
  );
};
