import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle, Loader2, Minus, Plus, ShoppingBag, Tag, Trash2, XCircle } from "lucide-react";
import { cartApi } from "@/modules/cart/api/cart.api";
import { couponApi } from "@/modules/cart/api/coupon.api";
import { tokenStore } from "@/modules/auth/store/token.store";

type CartLine = {
  product: null | {
    id: string; name: string; slug: string;
    image: string; price: number; compareAtPrice?: number;
    category: string; brand?: string;
  };
  quantity: number; subtotal: number;
};

type CartResponse = { id: string | null; items: CartLine[]; itemCount: number; total: number; };

const formatPrice = (value: number) =>
  `${new Intl.NumberFormat("vi-VN").format(value)} đ`;

export const CartPage = () => {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent: number } | null>(null);
  const [couponError, setCouponError] = useState("");

  useEffect(() => {
    if (!tokenStore.get()) { navigate("/login"); return; }
    cartApi.get().then((r) => setCart(r.data as CartResponse)).finally(() => setLoading(false));
  }, [navigate]);

  const refreshCart = async () => {
    const r = await cartApi.get(); setCart(r.data as CartResponse);
  };

  const changeQuantity = async (productId: string, quantity: number) => {
    setSavingId(productId);
    try { const r = await cartApi.updateItem(productId, { quantity }); setCart(r.data as CartResponse); }
    finally { setSavingId(null); }
  };

  const removeItem = async (productId: string) => {
    setSavingId(productId);
    try { const r = await cartApi.removeItem(productId); setCart(r.data as CartResponse); }
    finally { setSavingId(null); }
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponLoading(true); setCouponError("");
    try {
      const r = await couponApi.validate(couponInput.trim());
      setAppliedCoupon({ code: r.data.code, discountPercent: r.data.discountPercent });
      setCouponInput("");
    } catch (e: any) {
      setCouponError(e?.response?.data?.message ?? "Mã giảm giá không hợp lệ");
      setAppliedCoupon(null);
    } finally { setCouponLoading(false); }
  };

  const handleCheckout = async () => {
    if (checkoutLoading) return;
    setCheckoutLoading(true);
    try {
      const r = await cartApi.createStripeCheckout();
      const url = r.data?.checkoutUrl as string | undefined;
      if (!url) throw new Error("Không tạo được phiên thanh toán Stripe.");
      window.location.assign(url);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Thanh toán thất bại, vui lòng thử lại.");
    } finally { setCheckoutLoading(false); }
  };

  const itemCount = useMemo(() => cart?.itemCount ?? 0, [cart]);
  const subtotal = cart?.total ?? 0;
  const discount = appliedCoupon ? Math.round(subtotal * appliedCoupon.discountPercent / 100) : 0;
  const finalTotal = subtotal - discount;

  if (loading) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2 className="size-8 animate-spin text-primary" />
    </div>
  );

  return (
    <main className="min-h-screen bg-[#f7f9fb] py-8 dark:bg-background">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-secondary">Giỏ hàng</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-primary">Sản phẩm đã chọn</h1>
          </div>
          <Link to="/categories" className="text-sm font-semibold text-secondary hover:underline">
            Tiếp tục mua sắm
          </Link>
        </div>

        {!cart || itemCount === 0 ? (
          <div className="rounded-3xl border bg-white p-10 text-center shadow-sm dark:bg-card dark:border-border">
            <ShoppingBag className="mx-auto mb-4 size-12 text-muted-foreground/30" />
            <p className="text-lg font-semibold text-primary">Giỏ hàng đang trống</p>
            <p className="mt-2 text-sm text-muted-foreground">Hãy quay lại danh mục và thêm sản phẩm vào giỏ.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/categories" className="inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:opacity-90">Xem sản phẩm</Link>
              <Link to="/orders" className="inline-flex rounded-xl border border-border px-5 py-3 font-semibold text-primary hover:bg-muted">Đơn hàng của tôi</Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
            {/* Cart items */}
            <div className="space-y-4">
              {cart.items.map((line) => {
                if (!line.product) return null;
                const p = line.product;
                return (
                  <div key={p.id} className="rounded-3xl border bg-white p-4 shadow-sm dark:bg-card dark:border-border md:p-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center">
                      <img src={p.image} alt={p.name} className="size-28 rounded-2xl object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="rounded-full bg-muted px-3 py-1">{p.category}</span>
                          <span>{p.brand ?? "LUXE"}</span>
                        </div>
                        <Link to={`/products/${p.slug}`} className="mt-2 block text-lg font-semibold text-primary hover:text-secondary">
                          {p.name}
                        </Link>
                        {p.compareAtPrice && (
                          <p className="mt-1 text-sm text-muted-foreground line-through">{formatPrice(p.compareAtPrice)}</p>
                        )}
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <div className="inline-flex items-center rounded-xl border border-border bg-background">
                            <button onClick={() => changeQuantity(p.id, Math.max(1, line.quantity - 1))}
                              disabled={savingId === p.id}
                              className="px-3 py-2 text-muted-foreground transition hover:text-primary disabled:opacity-40">
                              <Minus className="size-4" />
                            </button>
                            <span className="min-w-12 px-4 text-center font-semibold text-primary">
                              {savingId === p.id ? <Loader2 className="mx-auto size-4 animate-spin" /> : line.quantity}
                            </span>
                            <button onClick={() => changeQuantity(p.id, line.quantity + 1)}
                              disabled={savingId === p.id}
                              className="px-3 py-2 text-muted-foreground transition hover:text-primary disabled:opacity-40">
                              <Plus className="size-4" />
                            </button>
                          </div>
                          <button onClick={() => removeItem(p.id)} disabled={savingId === p.id}
                            className="inline-flex items-center gap-2 rounded-xl border border-destructive/30 px-4 py-2 text-sm font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-40">
                            <Trash2 className="size-4" />Xóa
                          </button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Thành tiền</p>
                        <p className="mt-1 text-2xl font-bold text-primary">{formatPrice(line.subtotal)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Order summary */}
            <aside className="h-fit space-y-4 rounded-3xl border bg-white p-6 shadow-sm dark:bg-card dark:border-border">
              <p className="text-sm uppercase tracking-[0.2em] text-secondary">Tóm tắt đơn hàng</p>

              {/* Coupon input */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Tag className="size-3.5" />Mã giảm giá
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 dark:bg-emerald-900/20 dark:border-emerald-800">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="size-4 text-emerald-600" />
                      <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {appliedCoupon.code} — Giảm {appliedCoupon.discountPercent}%
                      </span>
                    </div>
                    <button type="button" onClick={() => setAppliedCoupon(null)} className="text-emerald-600 hover:text-destructive">
                      <XCircle className="size-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCouponError(""); }}
                      onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                      placeholder="Nhập mã..."
                      className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-mono uppercase outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder:normal-case"
                    />
                    <button type="button" onClick={handleApplyCoupon} disabled={couponLoading || !couponInput.trim()}
                      className="flex items-center gap-1.5 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground disabled:opacity-40">
                      {couponLoading ? <Loader2 className="size-4 animate-spin" /> : "Áp dụng"}
                    </button>
                  </div>
                )}
                {couponError && (
                  <p className="flex items-center gap-1.5 text-xs text-destructive">
                    <XCircle className="size-3.5" />{couponError}
                  </p>
                )}
              </div>

              {/* Price breakdown */}
              <div className="space-y-3 border-t border-border pt-4 text-sm text-muted-foreground">
                <div className="flex justify-between">
                  <span>Tạm tính ({cart.itemCount} sản phẩm)</span>
                  <span className="font-semibold text-foreground">{formatPrice(subtotal)}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Giảm giá ({appliedCoupon.discountPercent}%)</span>
                    <span className="font-semibold">-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Vận chuyển</span>
                  <span className="font-semibold text-emerald-600">Miễn phí</span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="text-base font-bold text-foreground">Tổng cộng</span>
                  <span className="text-xl font-black text-primary">{formatPrice(finalTotal)}</span>
                </div>
              </div>

              <button onClick={handleCheckout} disabled={checkoutLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
                {checkoutLoading && <Loader2 className="size-4 animate-spin" />}
                {checkoutLoading ? "Đang chuyển đến Stripe..." : "Thanh toán ngay"}
              </button>

              <Link to="/orders" className="block w-full rounded-xl border border-border py-3 text-center font-semibold text-primary transition hover:bg-muted">
                Đơn hàng của tôi
              </Link>
              <button onClick={refreshCart} className="w-full rounded-xl border border-border py-2.5 text-sm text-muted-foreground transition hover:text-foreground">
                Tải lại giỏ hàng
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
};
