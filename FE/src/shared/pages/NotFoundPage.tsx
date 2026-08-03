import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, Search, ShoppingBag } from 'lucide-react';

export const NotFoundPage = () => {
  const navigate = useNavigate();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f7f9fb] px-4 py-16 dark:bg-background">
      {/* Big 404 */}
      <div className="relative select-none">
        <p className="text-[180px] font-black leading-none tracking-tighter text-primary/5 dark:text-primary/10 md:text-[240px]">
          404
        </p>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="flex size-20 items-center justify-center rounded-3xl bg-primary shadow-xl shadow-primary/20">
            <Search className="size-10 text-white" />
          </div>
        </div>
      </div>

      {/* Text */}
      <div className="mt-6 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-secondary">Lỗi 404</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-primary md:text-5xl">
          Trang không tồn tại
        </h1>
        <p className="mx-auto mt-4 max-w-md leading-relaxed text-muted-foreground">
          Trang bạn đang tìm kiếm có thể đã bị xóa, đổi tên hoặc tạm thời không khả dụng.
        </p>
      </div>

      {/* Quick links */}
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link to="/"
          className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 active:scale-95">
          <Home className="size-4" />Trang chủ
        </Link>
        <Link to="/categories"
          className="inline-flex items-center gap-2 rounded-2xl border border-border bg-white px-6 py-3 font-semibold text-primary transition hover:bg-muted active:scale-95 dark:bg-card">
          <ShoppingBag className="size-4" />Xem sản phẩm
        </Link>
        <button type="button" onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-2xl border border-border bg-white px-6 py-3 font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95 dark:bg-card">
          <ArrowLeft className="size-4" />Quay lại
        </button>
      </div>

      {/* Suggestion links */}
      <div className="mt-12 text-center">
        <p className="mb-4 text-sm font-semibold text-muted-foreground">Bạn có thể muốn xem:</p>
        <div className="flex flex-wrap justify-center gap-2">
          {[
            { label: 'Đơn hàng của tôi', to: '/orders' },
            { label: 'Giỏ hàng', to: '/cart' },
            { label: 'Tài khoản', to: '/profile' },
          ].map((link) => (
            <Link key={link.to} to={link.to}
              className="rounded-full border border-border bg-white px-4 py-1.5 text-sm text-muted-foreground transition hover:border-primary hover:text-primary dark:bg-card">
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
};
