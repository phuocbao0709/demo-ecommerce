import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Heart, LayoutGrid, Search, ShoppingCart } from "lucide-react";
import { productApi } from "@/modules/product/api/product.api";
import { cn } from "@/shared/lib/utils";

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

const categories = [
  { key: "Laptop", title: "Laptop" },
  { key: "iPhone", title: "iPhone" }
] as const;

const formatPrice = (value: number) => `${new Intl.NumberFormat("vi-VN").format(value)} đ`;

export const CategoryPage = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<(typeof categories)[number]["key"]>("Laptop");
  const [products, setProducts] = useState<CategoryProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    const run = async () => {
      try {
        const [laptopRes, iphoneRes] = await Promise.all([
          productApi.list({ category: "Laptop", limit: 12 }),
          productApi.list({ category: "iPhone", limit: 12 })
        ]);

        const merged = [...(laptopRes.data?.items ?? []), ...(iphoneRes.data?.items ?? [])].map((product: any) => ({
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
          rating: product.rating,
          reviewCount: product.reviewCount,
          isNew: product.isNew
        }));

        setProducts(merged);
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, []);

  const activeProducts = useMemo(
    () =>
      products.filter((product) => {
        const matchCategory = product.category === selectedCategory;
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

  return (
    <main className="min-h-screen bg-[#f7f9fb] text-[#191c1e]">
      <header className="sticky top-0 z-50 w-full bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-4 md:px-16">
          <Link to="/" className="text-[2rem] font-extrabold tracking-[-0.08em] text-primary">
            LUXE
          </Link>

          <nav className="hidden items-center gap-10 md:flex">
            <Link to="/" className="text-base font-medium text-slate-500 transition-colors hover:text-primary">
              Trang chủ
            </Link>
            <Link to="/categories" className="border-b-2 border-secondary pb-1 text-base font-semibold text-secondary">
              Sản phẩm
            </Link>
            <a href="#" className="text-base font-medium text-slate-500 transition-colors hover:text-primary">
              Bộ sưu tập
            </a>
            <a href="#" className="text-base font-medium text-slate-500 transition-colors hover:text-primary">
              Giảm giá
            </a>
            <Link to="/orders" className="text-base font-medium text-slate-500 transition-colors hover:text-primary">
              Đơn hàng của tôi
            </Link>
          </nav>

          <div className="flex items-center gap-4 text-primary">
            <button
              type="button"
              onClick={() => setSearchOpen((open) => !open)}
              className="transition-transform duration-200 hover:scale-105 hover:text-secondary"
              aria-label="Tìm kiếm sản phẩm"
            >
              <Search className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode((mode) => (mode === "grid" ? "list" : "grid"))}
              className="transition-transform duration-200 hover:scale-105 hover:text-secondary"
              aria-label={viewMode === "grid" ? "Chuyển sang chế độ danh sách" : "Chuyển sang chế độ lưới"}
            >
              <LayoutGrid className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate("/cart")}
              className="relative transition-transform duration-200 hover:scale-105 hover:text-secondary"
              aria-label="Đi tới giỏ hàng"
            >
              <ShoppingCart className="size-5" />
              <span className="absolute -right-2 -top-2 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">3</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 md:px-16">
        {searchOpen ? (
          <div className="mb-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <Search className="size-4 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Tìm theo tên, thương hiệu hoặc mô tả..."
                className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-slate-400"
              />
            </label>
          </div>
        ) : null}

        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <nav className="flex items-center gap-2 text-sm text-slate-500">
            <Link to="/" className="transition-colors hover:text-primary">
              Trang chủ
            </Link>
            <span className="text-slate-300">/</span>
            <Link to="/categories" className="transition-colors hover:text-primary">
              Sản phẩm
            </Link>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-primary">{selectedCategory}</span>
          </nav>

          <div className="flex items-center gap-3">
            <span className="whitespace-nowrap text-sm text-slate-500">Sắp xếp theo:</span>
            <select className="min-w-[200px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-primary outline-none transition focus:border-secondary">
              <option>Mới nhất</option>
              <option>Giá: Thấp đến Cao</option>
              <option>Giá: Cao đến Thấp</option>
              <option>Phổ biến nhất</option>
            </select>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[288px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-28 space-y-10 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <div>
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-primary">Danh mục</h3>
                <div className="space-y-3">
                  {categories.map((category) => (
                    <button
                      key={category.key}
                      onClick={() => setSelectedCategory(category.key)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all",
                        selectedCategory === category.key
                          ? "border-secondary bg-secondary/10 text-secondary"
                          : "border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary"
                      )}
                    >
                      <span className="font-medium">{category.title}</span>
                      <span className="text-xs">{products.filter((p) => p.category === category.key).length}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-primary">Thương hiệu</h3>
                <div className="space-y-3 text-sm text-slate-600">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input type="checkbox" className="size-4 rounded border-slate-300 text-secondary focus:ring-secondary" />
                    <span>Apple</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-3">
                    <input type="checkbox" className="size-4 rounded border-slate-300 text-secondary focus:ring-secondary" />
                    <span>Samsung</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-3">
                    <input type="checkbox" className="size-4 rounded border-slate-300 text-secondary focus:ring-secondary" />
                    <span>Lenovo</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-3">
                    <input type="checkbox" className="size-4 rounded border-slate-300 text-secondary focus:ring-secondary" />
                    <span>ASUS</span>
                  </label>
                </div>
              </div>

              <div>
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-primary">Khoảng giá</h3>
                <div className="space-y-4">
                  <input type="range" min="0" max="50000000" className="w-full accent-secondary" />
                  <div className="flex items-center justify-between text-sm text-slate-500">
                    <span>0 đ</span>
                    <span>50,000,000 đ</span>
                  </div>
                </div>
              </div>

              <button className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-secondary">
                Áp dụng
              </button>
            </div>
          </aside>

          <section>
            <div className="mb-6 flex flex-wrap gap-3 lg:hidden">
              {categories.map((category) => (
                <button
                  key={category.key}
                  onClick={() => setSelectedCategory(category.key)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm font-semibold transition-all",
                    selectedCategory === category.key
                      ? "border-secondary bg-secondary text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary"
                  )}
                >
                  {category.title}
                </button>
              ))}
            </div>

            <div
              className={cn(
                "gap-5",
                viewMode === "grid" ? "grid sm:grid-cols-2 xl:grid-cols-3" : "grid grid-cols-1"
              )}
            >
              {loading ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="h-[420px] animate-pulse rounded-3xl bg-white shadow-sm ring-1 ring-slate-200" />
                ))
              ) : activeProducts.length ? (
                activeProducts.map((product) => (
                  <Link
                    key={product.id}
                    to={`/products/${product.slug}`}
                    className={cn(
                      "group overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl",
                      viewMode === "list" ? "flex flex-col sm:flex-row" : ""
                    )}
                  >
                    <div
                      className={cn(
                        "relative overflow-hidden bg-slate-100",
                        viewMode === "grid" ? "aspect-[3/4]" : "aspect-square sm:w-[260px] sm:shrink-0"
                      )}
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute left-4 top-4 flex gap-2">
                        {product.isNew ? <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">Mới</span> : null}
                        {product.discountPercent ? <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-white">-{product.discountPercent}%</span> : null}
                      </div>
                      <button className="absolute bottom-4 right-4 flex size-11 items-center justify-center rounded-full bg-white/95 text-primary shadow-lg opacity-0 translate-y-3 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-secondary hover:text-white">
                        <ShoppingCart className="size-4" />
                      </button>
                    </div>

                    <div className={cn("p-5", viewMode === "list" ? "flex-1" : "")}>
                      <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                        <span>{product.brand ?? "LUXE"}</span>
                        <span>★ {product.rating.toFixed(1)}</span>
                      </div>
                      <h3 className="mb-2 line-clamp-2 min-h-[3.2rem] text-lg font-semibold text-primary transition-colors group-hover:text-secondary">
                        {product.name}
                      </h3>
                      <p className="mb-4 line-clamp-2 text-sm leading-6 text-slate-500">{product.description}</p>
                      <div className="flex items-end justify-between">
                        <div>
                          {product.compareAtPrice ? <div className="text-xs text-slate-400 line-through">{formatPrice(product.compareAtPrice)}</div> : null}
                          <div className="text-xl font-semibold text-primary">{formatPrice(product.price)}</div>
                        </div>
                        <div className="flex gap-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                          <button className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-primary transition-colors hover:bg-secondary hover:text-white">
                            <Heart className="size-4" />
                          </button>
                          <button className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-primary transition-colors hover:bg-secondary hover:text-white">
                            <LayoutGrid className="size-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="col-span-full rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
                  Không có sản phẩm trong danh mục này.
                </div>
              )}
            </div>

            <div className="mt-10 flex items-center justify-center gap-2">
              <button className="flex size-12 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:border-primary hover:text-primary">
                <ChevronLeft className="size-5" />
              </button>
              <button className="flex size-12 items-center justify-center rounded-xl bg-primary text-white shadow-md">1</button>
              <button className="flex size-12 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:border-primary hover:text-primary">2</button>
              <button className="flex size-12 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:border-primary hover:text-primary">3</button>
              <span className="px-2 text-slate-400">...</span>
              <button className="flex size-12 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:border-primary hover:text-primary">10</button>
              <button className="flex size-12 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:border-primary hover:text-primary">
                <ChevronRight className="size-5" />
              </button>
            </div>
          </section>
        </div>
      </main>
    </main>
  );
};


