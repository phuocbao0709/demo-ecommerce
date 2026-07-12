import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { cartApi } from '../api/cart.api';

type ConfirmState = 'loading' | 'success' | 'error';

export const CheckoutSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const [state, setState] = useState<ConfirmState>('loading');
  const [message, setMessage] = useState('Dang xac nhan thanh toan va tao don hang...');
  const [orderCode, setOrderCode] = useState<string | null>(null);
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    let cancelled = false;

    const confirmCheckout = async () => {
      if (!sessionId) {
        setState('error');
        setMessage('Khong tim thay session thanh toan tu Stripe.');
        return;
      }

      try {
        const response = await cartApi.confirmStripeCheckout(sessionId);
        if (cancelled) return;

        setState('success');
        setOrderCode(response.data?.orderCode ?? null);
        setMessage('Thanh toan da duoc xac nhan va don hang cua ban da duoc tao thanh cong.');
      } catch (error: any) {
        if (cancelled) return;

        setState('error');
        setMessage(error?.response?.data?.message ?? 'Khong the xac nhan thanh toan. Vui long thu tai lai sau.');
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
          {state === 'success' ? 'Thanh toan thanh cong' : 'Dang xu ly thanh toan'}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-primary">
          {state === 'success' ? 'Don hang cua ban da duoc ghi nhan' : 'He thong dang doi chieu giao dich'}
        </h1>
        <p className="mt-4 text-slate-600">{message}</p>
        {orderCode ? <p className="mt-3 text-sm font-semibold text-primary">Ma don hang: {orderCode}</p> : null}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/orders" className="rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-secondary">
            Xem don hang
          </Link>
          <Link to="/categories" className="rounded-xl border px-5 py-3 font-semibold text-primary hover:bg-slate-50">
            Tiep tuc mua sam
          </Link>
        </div>
      </div>
    </main>
  );
};

