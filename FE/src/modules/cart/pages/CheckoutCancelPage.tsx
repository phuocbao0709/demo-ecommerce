import { Link } from "react-router-dom";

export const CheckoutCancelPage = () => {
  return (
    <main className="min-h-screen bg-[#f7f9fb] px-4 py-16">
      <div className="mx-auto max-w-2xl rounded-3xl border bg-white p-8 text-center shadow-sm">
        <p className="text-sm uppercase tracking-[0.25em] text-secondary">Thanh toán bị hủy</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-primary">Bạn chưa hoàn tất thanh toán</h1>
        <p className="mt-4 text-slate-600">Bạn có thể quay lại giỏ hàng để thử thanh toán lại hoặc tiếp tục xem sản phẩm.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/cart" className="rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-secondary">Quay lại giỏ hàng</Link>
          <Link to="/categories" className="rounded-xl border px-5 py-3 font-semibold text-primary hover:bg-slate-50">Xem sản phẩm</Link>
        </div>
      </div>
    </main>
  );
};
