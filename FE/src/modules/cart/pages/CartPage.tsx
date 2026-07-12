import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { cartApi } from "@/modules/cart/api/cart.api";
import { tokenStore } from "@/modules/auth/store/token.store";

type CartLine = {
  product: null | {
    id: string;
    name: string;
    slug: string;
    image: string;
    price: number;
    compareAtPrice?: number;
    category: string;
    brand?: string;
  };
  quantity: number;
  subtotal: number;
};

type CartResponse = {
  id: string | null;
  items: CartLine[];
  itemCount: number;
  total: number;
};

const formatPrice = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)} đ`;

export const CartPage = () => {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  useEffect(() => {
    const token = tokenStore.get();
    if (!token) {
      navigate("/login");
      return;
    }

    const run = async () => {
      try {
        const response = await cartApi.get();
        setCart(response.data as CartResponse);
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [navigate]);

  const refreshCart = async () => {
    const response = await cartApi.get();
    setCart(response.data as CartResponse);
  };

  const changeQuantity = async (productId: string, quantity: number) => {
    setSavingId(productId);
    try {
      const response = await cartApi.updateItem(productId, { quantity });
      setCart(response.data as CartResponse);
    } finally {
      setSavingId(null);
    }
  };

  const removeItem = async (productId: string) => {
    setSavingId(productId);
    try {
      const response = await cartApi.removeItem(productId);
      setCart(response.data as CartResponse);
    } finally {
      setSavingId(null);
    }
  };

  const handleCheckout = async () => {
    if (checkoutLoading) return;
    setCheckoutLoading(true);
    try {
      const response = await cartApi.createStripeCheckout();
      const checkoutUrl = response.data?.checkoutUrl as string | undefined;
      if (!checkoutUrl) {
        throw new Error("Không tạo được phiên thanh toán Stripe.");
      }
      window.location.assign(checkoutUrl);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Thanh toán thất bại, vui lòng thử lại.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const itemCount = useMemo(() => cart?.itemCount ?? 0, [cart]);

  if (loading) {
    return <main className="mx-auto max-w-6xl px-4 py-10">Loading...</main>;
  }

  return (
    <main className="min-h-screen bg-[#f7f9fb] py-8">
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
          <div className="rounded-3xl border bg-white p-10 text-center shadow-sm">
            <ShoppingBag className="mx-auto mb-4 size-12 text-slate-300" />
            <p className="text-lg font-semibold text-primary">Giỏ hàng đang trống</p>
            <p className="mt-2 text-sm text-slate-500">Hãy quay lại danh mục và thêm sản phẩm vào giỏ.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/categories" className="inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-secondary">
                Xem sản phẩm
              </Link>
              <Link to="/orders" className="inline-flex rounded-xl border px-5 py-3 font-semibold text-primary hover:bg-slate-50">
                Đơn hàng của tôi
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
            <div className="space-y-4">
              {cart.items.map((line) => {
                if (!line.product) return null;
                const product = line.product;

                return (
                  <div key={product.id} className="rounded-3xl border bg-white p-4 shadow-sm md:p-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center">
                      <img src={product.image} alt={product.name} className="h-28 w-28 rounded-2xl object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="rounded-full bg-slate-100 px-3 py-1">{product.category}</span>
                          <span>{product.brand ?? "LUXE"}</span>
                        </div>
                        <Link to={`/products/${product.slug}`} className="mt-2 block text-lg font-semibold text-primary hover:text-secondary">
                          {product.name}
                        </Link>
                        <p className="mt-1 text-sm text-slate-500 line-clamp-2">
                          {product.compareAtPrice ? `Giá gốc: ${formatPrice(product.compareAtPrice)}` : ""}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <div className="inline-flex items-center rounded-xl border">
                            <button
                              className="cursor-pointer px-3 py-2 text-slate-600 transition ease-in-out hover:text-primary"
                              onClick={() => changeQuantity(product.id, Math.max(1, line.quantity - 1))}
                              disabled={savingId === product.id}
                            >
                              <Minus className="size-4" />
                            </button>
                            <span className="min-w-12 px-4 text-center font-semibold text-primary">{line.quantity}</span>
                            <button
                              className="cursor-pointer px-3 py-2 text-slate-600 transition ease-in-out hover:text-primary"
                              onClick={() => changeQuantity(product.id, line.quantity + 1)}
                              disabled={savingId === product.id}
                            >
                              <Plus className="size-4" />
                            </button>
                          </div>
                          <button
                            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition ease-in-out hover:bg-red-50"
                            onClick={() => removeItem(product.id)}
                            disabled={savingId === product.id}
                          >
                            <Trash2 className="size-4" />
                            Xóa
                          </button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Thành tiền</p>
                        <p className="mt-1 text-2xl font-bold text-primary">{formatPrice(line.subtotal)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="h-fit rounded-3xl border bg-white p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.2em] text-secondary">Tóm tắt đơn hàng</p>
              <div className="mt-6 space-y-4 text-sm text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Số lượng</span>
                  <span className="font-semibold text-primary">{cart.itemCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Tạm tính</span>
                  <span className="font-semibold text-primary">{formatPrice(cart.total)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Vận chuyển</span>
                  <span className="font-semibold text-primary">Miễn phí</span>
                </div>
              </div>
              <button
                onClick={handleCheckout}
                disabled={checkoutLoading}
                className="mt-8 w-full cursor-pointer rounded-xl bg-primary px-5 py-3 font-semibold text-white transition ease-in-out hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-70"
              >
                {checkoutLoading ? 'Đang chuyển sang Stripe...' : 'Thanh toán'}
              </button>
              <Link to="/orders" className="mt-3 block w-full rounded-xl border px-5 py-3 text-center font-semibold text-primary transition ease-in-out hover:bg-slate-50">
                Đơn hàng của tôi
              </Link>
              <button onClick={refreshCart} className="mt-3 w-full rounded-xl border px-5 py-3 font-semibold text-primary transition ease-in-out hover:bg-slate-50">
                Tải lại giỏ hàng
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
};
