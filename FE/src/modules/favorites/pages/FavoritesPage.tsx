import { useEffect, useState } from "react";
import { Heart, ShoppingCart, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { cartApi } from "@/modules/cart/api/cart.api";
import { tokenStore } from "@/modules/auth/store/token.store";
import { favoritesStore, type FavoriteProduct } from "@/modules/favorites/store/favorites.store";

const formatPrice = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)} đ`;

export const FavoritesPage = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<FavoriteProduct[]>(() => favoritesStore.getAll());

  useEffect(() => {
    const sync = () => setItems(favoritesStore.getAll());
    window.addEventListener("favorites:changed", sync);
    return () => window.removeEventListener("favorites:changed", sync);
  }, []);

  const removeFavorite = (productId: string) => {
    favoritesStore.remove(productId);
    setItems(favoritesStore.getAll());
  };

  const addToCart = async (productId: string) => {
    if (!tokenStore.get()) {
      navigate("/login");
      return;
    }

    await cartApi.addItem({ productId, quantity: 1 });
    navigate("/cart");
  };

  return (
    <main className="min-h-screen bg-[#f7f9fb] text-[#191c1e]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 lg:px-8">
          <Link to="/" className="text-3xl font-black tracking-tight text-primary">LUXE</Link>
          <Link to="/categories" className="rounded-full border border-slate-200 px-5 py-2 text-sm font-bold transition hover:border-primary hover:text-primary">Tiếp tục mua sắm</Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full bg-rose-50 text-rose-600">
            <Heart className="size-5 fill-current" />
          </span>
          <div>
            <h1 className="text-3xl font-black">Sản phẩm yêu thích</h1>
            <p className="text-sm font-semibold text-slate-500">{items.length} sản phẩm đã lưu</p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-lg font-bold">Bạn chưa có sản phẩm yêu thích.</p>
            <Link to="/categories" className="mt-5 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-bold text-white transition hover:bg-secondary">Khám phá sản phẩm</Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => (
              <article key={item.id} className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
                <Link to={`/products/${item.slug}`} className="block aspect-square bg-slate-100">
                  <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                </Link>
                <div className="space-y-4 p-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">{item.category ?? item.brand ?? "LUXE"}</p>
                    <Link to={`/products/${item.slug}`} className="mt-2 line-clamp-2 block text-lg font-black text-primary hover:text-secondary">{item.name}</Link>
                    <p className="mt-2 font-bold">{formatPrice(item.price)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => addToCart(item.id)} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-white transition hover:bg-secondary">
                      <ShoppingCart className="size-4" />
                      Thêm giỏ
                    </button>
                    <button type="button" onClick={() => removeFavorite(item.id)} className="grid size-10 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-rose-50 hover:text-rose-600" aria-label="Xóa yêu thích">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
