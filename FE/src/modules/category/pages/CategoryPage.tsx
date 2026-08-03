import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Heart, Search, ShoppingCart, Star } from "lucide-react";
import { cartApi } from "@/modules/cart/api/cart.api";
import { tokenStore } from "@/modules/auth/store/token.store";
import { favoritesStore } from "@/modules/favorites/store/favorites.store";
import { productApi } from "@/modules/product/api/product.api";
import { cn } from "@/shared/lib/utils";
import { StoreHeader } from "@/shared/components/layout/StoreHeader";

type SortBy = "default" | "price-asc" | "price-desc" | "discount-desc";

type CategoryProduct = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  compareAtPrice?: number;
  discountPercent?: number;
  image: string;
  category: string;
  brand?: string;
  rating: number;
  reviewCount: number;
  isNew: boolean;
};

const formatPrice = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)} đ`;

const headerCategories = ["Mac", "iPad", "iPhone", "Watch"];

const normalizeText = (value?: string) =>
  (value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const productMatchesCategory = (product: CategoryProduct, category: string) => {
  if (category === "all") return true;

  const normalizedCategory = normalizeText(category);
  return [product.category, product.brand, product.name, product.description]
    .filter(Boolean)
    .some((value) => normalizeText(value).includes(normalizedCategory));
};

export const CategoryPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedCategory, setSelectedCategory] = useState(() => new URLSearchParams(location.search).get("category") ?? "all");
  const [products, setProducts] = useState<CategoryProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(() => new URLSearchParams(location.search).get("q") ?? "");
  const [sortBy, setSortBy] = useState<SortBy>(() => (new URLSearchParams(location.search).get("sortBy") as SortBy | null) ?? "default");
  const [viewMode] = useState<"grid" | "list">("grid");
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => favoritesStore.getAll().map((item) => item.id));

  useEffect(() => {
    const syncFavorites = () => setFavoriteIds(favoritesStore.getAll().map((item) => item.id));
    window.addEventListener("favorites:changed", syncFavorites);
    return () => window.removeEventListener("favorites:changed", syncFavorites);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const query = params.get("q") ?? "";
    setSearchQuery(query);
    setSelectedCategory(params.get("category") ?? "all");
    setSortBy((params.get("sortBy") as SortBy | null) ?? "default");
    if (query) setSearchOpen(true);
  }, [location.search]);

  useEffect(() => {
    const run = async () => {
      try {
        const productsRes = await productApi.list({ limit: 100, search: new URLSearchParams(location.search).get("q") ?? undefined });
        const items = (productsRes.data?.items ?? []).map((product: any) => ({
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          discountPercent: product.discountPercent,
          image: product.image,
          category: product.category,
          brand: product.brand,
          rating: product.rating ?? 0,
          reviewCount: product.reviewCount ?? 0,
          isNew: product.isNew
        }));
        setProducts(items);
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [location.search]);

  const categories = useMemo(() => {
    const uniqueCategories = Array.from(new Set(products.map((product) => product.category).filter(Boolean)));
    const existingCategories = uniqueCategories.map((category) => ({ key: category, title: category }));
    const missingHeaderCategories = headerCategories
      .filter((category) => !uniqueCategories.some((item) => normalizeText(item) === normalizeText(category)))
      .map((category) => ({ key: category, title: category }));

    return [{ key: "all", title: "Tất cả" }, ...missingHeaderCategories, ...existingCategories];
  }, [products]);

  const activeProducts = useMemo(
    () =>
      products.filter((product) => {
        const matchCategory = productMatchesCategory(product, selectedCategory);
        const query = searchQuery.trim().toLowerCase();
        const matchSearch =
          query.length === 0 ||
          [product.name, product.description, product.brand, product.category]
            .filter(Boolean)
            .some((value) => value!.toLowerCase().includes(query));

        return matchCategory && matchSearch;
      }),
    [products, selectedCategory, searchQuery]
  );

  const sortedProducts = useMemo(() => {
    const items = [...activeProducts];

    if (sortBy === "price-asc") return items.sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") return items.sort((a, b) => b.price - a.price);
    if (sortBy === "discount-desc") {
      return items.sort((a, b) => {
        const discountA = a.discountPercent ?? (a.compareAtPrice ? ((a.compareAtPrice - a.price) / a.compareAtPrice) * 100 : 0);
        const discountB = b.discountPercent ?? (b.compareAtPrice ? ((b.compareAtPrice - b.price) / b.compareAtPrice) * 100 : 0);
        return discountB - discountA;
      });
    }

    return items;
  }, [activeProducts, sortBy]);

  const handleToggleFavorite = (product: CategoryProduct) => {
    favoritesStore.toggle({
      id: product.id,
      name: product.name,
      slug: product.slug,
      image: product.image,
      price: product.price,
      category: product.category,
      brand: product.brand
    });
    setFavoriteIds(favoritesStore.getAll().map((item) => item.id));
  };

  const handleAddToCart = async (productId: string) => {
    if (!tokenStore.get()) {
      navigate("/login");
      return;
    }

    await cartApi.addItem({ productId, quantity: 1 });
    navigate("/cart");
  };

  return (
    <main className="min-h-screen bg-[#f7f9fb] text-[#191c1e]">
      <StoreHeader />

      <section className="mx-auto max-w-[1440px] px-4 py-6 md:px-16">
        {searchOpen ? (
          <div className="mb-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <Search className="size-4 text-slate-400" />
              <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Tìm theo tên, thương hiệu hoặc mô tả..." className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-slate-400" />
            </label>
          </div>
        ) : null}

        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <nav className="flex items-center gap-2 text-sm text-slate-500">
            <Link to="/" className="transition-colors hover:text-primary">Trang chủ</Link>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-primary">{categories.find((category) => category.key === selectedCategory)?.title ?? "Tất cả"}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold text-slate-500">{sortedProducts.length} sản phẩm</p>
            <label className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 shadow-sm">
              <span>Sắp xếp</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value as SortBy)} className="bg-transparent text-sm font-semibold text-[#1d1d1f] outline-none">
                <option value="default">Mặc định</option>
                <option value="price-asc">Giá thấp đến cao</option>
                <option value="price-desc">Giá cao đến thấp</option>
                <option value="discount-desc">Giảm giá nhiều nhất</option>
              </select>
            </label>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[288px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-28 space-y-10 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <div>
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-primary">Danh mục</h3>
                <div className="space-y-3">
                  {categories.map((category) => (
                    <button key={category.key} type="button" onClick={() => setSelectedCategory(category.key)} className={cn("flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all", selectedCategory === category.key ? "border-secondary bg-secondary/10 text-secondary" : "border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary")}>
                      <span className="font-medium">{category.title}</span>
                      <span className="text-xs">{category.key === "all" ? products.length : products.filter((p) => productMatchesCategory(p, category.key)).length}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <section>
            <div className="mb-6 flex flex-wrap gap-3 lg:hidden">
              {categories.map((category) => (
                <button key={category.key} type="button" onClick={() => setSelectedCategory(category.key)} className={cn("rounded-full border px-4 py-2 text-sm font-semibold transition-all", selectedCategory === category.key ? "border-secondary bg-secondary text-white" : "border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary")}>{category.title}</button>
              ))}
            </div>

            <div className={cn("gap-5", viewMode === "grid" ? "grid sm:grid-cols-2 xl:grid-cols-3" : "grid grid-cols-1")}>
              {loading ? (
                Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-[420px] animate-pulse rounded-3xl bg-white shadow-sm ring-1 ring-slate-200" />)
              ) : sortedProducts.length ? (
                sortedProducts.map((product) => {
                  const isFavorite = favoriteIds.includes(product.id);
                  return (
                    <article key={product.id} className={cn("group overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl", viewMode === "list" ? "flex flex-col sm:flex-row" : "")}>
                      <Link to={`/products/${product.slug}`} className={cn("relative block overflow-hidden bg-slate-100 p-3", viewMode === "grid" ? "h-64" : "h-56 sm:h-auto sm:w-[260px] sm:shrink-0")}>
                        <img src={product.image} alt={product.name} className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105" />
                        <div className="absolute left-4 top-4 flex gap-2">
                          {product.isNew ? <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">Mới</span> : null}
                          {product.discountPercent ? <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-white">-{product.discountPercent}%</span> : null}
                        </div>
                      </Link>
                      <div className={cn("p-5", viewMode === "list" ? "flex-1" : "")}>
                        <div className="mb-3 flex items-center justify-between gap-3 text-xs text-slate-500"><span>{product.brand ?? "LUXE"}</span><span className="flex items-center gap-1 font-semibold text-slate-700"><Star className="size-3.5 fill-amber-400 text-amber-400" />{Number(product.rating ?? 0).toFixed(1)}{product.reviewCount ? <span className="font-normal text-slate-400">({product.reviewCount})</span> : null}</span></div>
                        <Link to={`/products/${product.slug}`} className="mb-2 line-clamp-2 block min-h-[3.2rem] text-lg font-semibold text-primary transition-colors hover:text-secondary">{product.name}</Link>
                        <p className="mb-4 line-clamp-2 text-sm leading-6 text-slate-500">{product.description}</p>
                        <div className="flex items-end justify-between gap-3">
                          <div>{product.compareAtPrice ? <div className="text-xs text-slate-400 line-through">{formatPrice(product.compareAtPrice)}</div> : null}<div className="text-xl font-semibold text-primary">{formatPrice(product.price)}</div></div>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => handleToggleFavorite(product)} className={cn("flex size-10 items-center justify-center rounded-full transition-colors", isFavorite ? "bg-rose-500 text-white hover:bg-rose-600" : "bg-slate-100 text-primary hover:bg-secondary hover:text-white")} aria-label="Yêu thích"><Heart className={cn("size-4", isFavorite ? "fill-current" : "")} /></button>
                            <button type="button" onClick={() => handleAddToCart(product.id)} className="flex size-10 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-secondary" aria-label="Thêm vào giỏ hàng"><ShoppingCart className="size-4" /></button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="col-span-full rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">Không có sản phẩm trong danh mục này.</div>
              )}
            </div>

            <div className="mt-10 flex items-center justify-center gap-2">
              <button className="flex size-12 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:border-primary hover:text-primary"><ChevronLeft className="size-5" /></button>
              <button className="flex size-12 items-center justify-center rounded-xl bg-primary text-white shadow-md">1</button>
              <button className="flex size-12 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:border-primary hover:text-primary"><ChevronRight className="size-5" /></button>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
};









