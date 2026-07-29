import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  return (
    <main className="min-h-screen bg-[#f7f9fb] px-4 py-16">
      <div className="mx-auto max-w-2xl rounded-3xl border bg-white p-8 text-center shadow-sm">
        <p className="text-sm uppercase tracking-[0.25em] text-secondary">
          {state === 'success' ? 'Thanh toán thành công' : 'Đang xử lý thanh toán'}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-primary">
          {state === 'success' ? 'Đơn hàng của bạn đã được ghi nhận' : 'Hệ thống đang đối chiếu giao dịch'}
        </h1>
        <p className="mt-4 text-slate-600">{message}</p>
        {orderCode ? <p className="mt-3 text-sm font-semibold text-primary">Ma đơn hàng: {orderCode}</p> : null}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/orders" className="rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-secondary">
            Xem đơn hàng
          </Link>
          <Link to="/categories" className="rounded-xl border px-5 py-3 font-semibold text-primary hover:bg-slate-50">
            Tiep tuc mua sam
          </Link>
        </div>
      </div>
    </main>
  );
};



