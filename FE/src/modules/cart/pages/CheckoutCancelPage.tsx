import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCcw, ShoppingBag, XCircle } from 'lucide-react';

export const CheckoutCancelPage = () => (
  <main className="flex min-h-screen items-center justify-center bg-[#f7f9fb] px-4 py-16 dark:bg-background">
    <div className="w-full max-w-lg">
      {/* Icon */}
      <div className="mb-8 flex justify-center">
        <div className="relative flex size-24 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
          <XCircle className="size-14 text-amber-500" />
        </div>
      </div>

      {/* Card */}
      <div className="rounded-3xl border border-border bg-white p-8 text-center shadow-xl dark:bg-card">
        <p className="text-xs font-bold uppercase tracking-widest text-secondary">Thanh toán bị hủy</p>

        <h1 className="mt-3 text-3xl font-black tracking-tight text-primary">
          Bạn chưa hoàn tất thanh toán
        </h1>

        <p className="mt-4 leading-relaxed text-muted-foreground">
          Đừng lo, giỏ hàng của bạn vẫn được lưu lại. Bạn có thể quay lại giỏ hàng và thử thanh toán bất cứ lúc nào.
        </p>

        {/* Reasons */}
        <div className="mx-auto mt-8 max-w-sm rounded-2xl border border-border bg-muted/40 p-5 text-left">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Lý do phổ biến</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {[
              'Thẻ bị từ chối hoặc hết hạn',
              'Thông tin thanh toán không đúng',
              'Phiên giao dịch hết thời gian',
              'Bạn chủ động hủy giao dịch',
            ].map((reason) => (
              <li key={reason} className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-muted-foreground/40 shrink-0" />
                {reason}
              </li>
            ))}
          </ul>
        </div>

        {/* CTA */}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/cart"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-white shadow-md transition hover:opacity-90 active:scale-95">
            <RefreshCcw className="size-4" />Thử lại thanh toán
          </Link>
          <Link to="/categories"
            className="inline-flex items-center gap-2 rounded-xl border border-border px-6 py-3 font-semibold text-primary transition hover:bg-muted active:scale-95">
            <ShoppingBag className="size-4" />Tiếp tục mua sắm
          </Link>
        </div>

        <Link to="/" className="mt-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary hover:underline">
          <ArrowLeft className="size-4" />Về trang chủ
        </Link>
      </div>
    </div>
  </main>
);
