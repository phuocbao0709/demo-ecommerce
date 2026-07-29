import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
  RefreshCcw,
  Headset,
  Mail,
  Star,
} from "lucide-react";
import { homeApi } from "../api/home.api";
import { bannerApi } from "@/modules/banner/api/banner.api";
import { cartApi } from "@/modules/cart/api/cart.api";
import { tokenStore } from "@/modules/auth/store/token.store";
import { StoreHeader } from "@/shared/components/layout/StoreHeader";

interface BannerItem {
  id?: string;
  imageUrl?: string;
  active?: boolean;
  order?: number;
}

interface ProductItem {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  price?: number | string;
  salePrice?: number | string;
  regularPrice?: number | string;
  compareAtPrice?: number | string;
  thumbnail?: string;
  image?: string;
  images?: string[];
  category?: string | { name?: string };
  slug?: string;
  isFlashSale?: boolean;
  flashSalePrice?: number | string;
  flashSaleStartsAt?: string;
  flashSaleEndsAt?: string;
  rating?: number | string;
  reviewCount?: number | string;
}

interface HomeResponse {
  hero?: {
    title?: string;
    description?: string;
    ctaPrimary?: string;
    ctaSecondary?: string;
    image?: string;
  };
  navigation?: Array<{
    label?: string;
    href?: string;
  }>;
  featuredProducts?: ProductItem[];
  flashSaleProducts?: ProductItem[];
  products?: ProductItem[];
  categories?: Array<{
    name?: string;
    count?: number;
    href?: string;
  }>;
  benefits?: Array<{
    title?: string;
    description?: string;
  }>;
}

interface CountdownValue {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
}

const getTimestamp = (value?: string) => {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
};

const getRemainingTime = (
  deadline: number | null,
  now: number,
): CountdownValue | null => {
  if (!deadline) return null;

  const total = Math.max(0, deadline - now);
  const days = Math.floor(total / 86400000);
  const hours = Math.floor((total % 86400000) / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);

  return { days, hours, minutes, seconds, total };
};

const getFlashSaleDeadline = (products: ProductItem[], now: number) => {
  const deadlines = products
    .map((product) => getTimestamp(product.flashSaleEndsAt))
    .filter(
      (timestamp): timestamp is number => timestamp !== null && timestamp > now,
    );

  return deadlines.length > 0 ? Math.min(...deadlines) : null;
};

const formatCountdownUnit = (value: number) => String(value).padStart(2, "0");

export function HomePage() {
  const navigate = useNavigate();
  const [data, setData] = useState<HomeResponse>({});
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      try {
        const [homeResponse, bannerResponse] = await Promise.all([
          homeApi.getHome(),
          bannerApi.list(),
        ]);
        const homeData = homeResponse.data ?? {};
        const bannerData = bannerResponse.data?.items ?? [];

        if (mounted) {
          setData(homeData);
          setBanners(bannerData);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    run();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveBannerIndex((current) => (current + 1) % banners.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [banners]);
  const products = data.featuredProducts ?? data.products ?? [];
  const flashSaleProducts = data.flashSaleProducts ?? [];
  const activeFlashSaleProducts = useMemo(
    () =>
      flashSaleProducts.filter((product) => {
        const startsAt = getTimestamp(product.flashSaleStartsAt);
        const endsAt = getTimestamp(product.flashSaleEndsAt);
        return (!startsAt || startsAt <= now) && (!endsAt || endsAt > now);
      }),
    [flashSaleProducts, now],
  );
  const flashSaleDeadline = useMemo(
    () => getFlashSaleDeadline(activeFlashSaleProducts, now),
    [activeFlashSaleProducts, now],
  );
  const flashSaleCountdown = getRemainingTime(flashSaleDeadline, now);

  useEffect(() => {
    if (flashSaleProducts.length === 0) return;

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, [flashSaleProducts.length]);

  const activeBanner = banners[activeBannerIndex];
  const hero = data.hero;
  const benefits = data.benefits ?? [];

  const formatPrice = (value: number | string | undefined) => {
    if (value === undefined || value === null || value === "") return "Liên hệ";
    if (typeof value === "string") return value;
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(value);
  };

  const renderRating = (product: ProductItem) => {
    const rating = Number(product.rating ?? 0);
    const reviewCount = Number(product.reviewCount ?? 0);
    if (!rating && !reviewCount) return null;

    return (
      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <span className="flex text-amber-400">
          {Array.from({ length: 5 }).map((_, index) => (
            <Star
              key={index}
              className={`size-3.5 ${index < Math.round(rating) ? "fill-current" : "fill-none text-slate-300"}`}
            />
          ))}
        </span>
        <span className="font-semibold text-slate-700">
          {rating.toFixed(1)}
        </span>
        {reviewCount > 0 ? (
          <span>({reviewCount.toLocaleString("vi-VN")} đánh giá)</span>
        ) : null}
      </div>
    );
  };
  const getDiscountLabel = (product: ProductItem) => {
    const price = Number(product?.price);
    const compareAtPrice = Number(
      product?.regularPrice ?? product?.compareAtPrice ?? product?.salePrice,
    );
    if (!price || !compareAtPrice || compareAtPrice <= price) return null;
    const percent = Math.round(
      ((compareAtPrice - price) / compareAtPrice) * 100,
    );
    return `-${percent}%`;
  };

  const handleAddToCart = async (product: ProductItem) => {
    const productId = product?._id ?? product?.id;
    if (!productId) return;

    if (!tokenStore.get()) {
      navigate("/login");
      return;
    }

    await cartApi.addItem({ productId, quantity: 1 });
    navigate("/cart");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <StoreHeader />

      <main className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-900 shadow-2xl">
          {activeBanner ? (
            <div className="relative min-h-[420px] md:min-h-[520px]">
              <img
                src={activeBanner.imageUrl}
                alt={`Banner ${activeBanner.id ?? activeBannerIndex + 1}`}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
            </div>
          ) : (
            <div className="grid min-h-[420px] gap-8 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800 p-8 text-white md:min-h-[520px] md:grid-cols-[1.1fr_0.9fr] md:p-12">
              <div className="flex flex-col justify-center">
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary/90">
                  Bộ sưu tập LUXE
                </p>
                <h1 className="mt-4 text-4xl font-black leading-tight md:text-6xl">
                  {hero?.title ?? "Khám phá sản phẩm công nghệ"}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-7 text-white/75 md:text-lg">
                  {hero?.description ??
                    "Khám phá những sản phẩm nổi bật, cập nhật liên tục từ API thay vì nội dung tĩnh."}
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    to="/categories"
                    className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary/90"
                  >
                    {hero?.ctaPrimary ?? "Khám phá ngay"}
                  </Link>
                  <Link
                    to="/cart"
                    className="rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    {hero?.ctaSecondary ?? "Xem giỏ hàng"}
                  </Link>
                </div>
              </div>
              <div className="relative hidden items-center justify-center md:flex">
                <div className="absolute inset-8 rounded-[2rem] bg-white/5 blur-3xl" />
                {hero?.image ? (
                  <img
                    src={hero.image}
                    alt="Hero"
                    className="relative z-10 max-h-[420px] w-full rounded-[2rem] object-cover shadow-2xl"
                  />
                ) : null}
              </div>
            </div>
          )}

          {banners.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveBannerIndex(
                    (current) =>
                      (current - 1 + banners.length) % banners.length,
                  )
                }
                className="absolute left-4 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-900 shadow-lg transition hover:bg-white"
                aria-label="Previous banner"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveBannerIndex(
                    (current) => (current + 1) % banners.length,
                  )
                }
                className="absolute right-4 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-900 shadow-lg transition hover:bg-white"
                aria-label="Next banner"
              >
                <ChevronRight className="size-5" />
              </button>
              <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 gap-2">
                {banners.map((banner, index) => (
                  <button
                    key={banner.id ?? `${banner.imageUrl ?? "banner"}-${index}`}
                    type="button"
                    onClick={() => setActiveBannerIndex(index)}
                    className={`h-2 rounded-full transition-all ${index === activeBannerIndex ? "w-10 bg-white" : "w-2 bg-white/45"}`}
                    aria-label={`Go to banner ${index + 1}`}
                  />
                ))}
              </div>
            </>
          ) : null}
        </section>
        {activeFlashSaleProducts.length > 0 ? (
          <section className="mt-12">
            <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-black uppercase tracking-[0.16em] text-rose-600">
                  Flashsale
                </div>
                <h2 className="text-3xl font-bold text-slate-900">
                  Sản phẩm đang giảm sốc
                </h2>
                <p className="mt-2 text-slate-500">
                  {flashSaleCountdown
                    ? "Ưu đãi kết thúc khi đồng hồ về 00:00:00"
                    : "Ưu đãi giới hạn được chọn riêng cho hôm nay"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {flashSaleCountdown ? (
                  <div className="flex items-center gap-2 rounded-2xl border border-rose-100 bg-white px-3 py-2 shadow-sm">
                    {[
                      { label: "Ngày", value: flashSaleCountdown.days },
                      { label: "Giờ", value: flashSaleCountdown.hours },
                      { label: "Phút", value: flashSaleCountdown.minutes },
                      { label: "Giây", value: flashSaleCountdown.seconds },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="min-w-14 rounded-xl bg-slate-950 px-3 py-2 text-center text-white"
                      >
                        <div className="text-lg font-black tabular-nums leading-none">
                          {formatCountdownUnit(item.value)}
                        </div>
                        <div className="mt-1 text-[10px] font-bold uppercase tracking-wide text-white/60">
                          {item.label}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
                <Link
                  to="/categories"
                  className="hidden rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-600 sm:inline-flex"
                >
                  Xem tất cả
                </Link>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {activeFlashSaleProducts.map((product) => {
                const id = product?._id ?? product?.id;
                const name = product?.name ?? product?.title ?? "Sản phẩm";
                const saleValue =
                  product?.flashSalePrice ??
                  product?.price ??
                  product?.salePrice;
                const originalValue =
                  product?.compareAtPrice ??
                  product?.regularPrice ??
                  product?.price;
                const image =
                  product?.thumbnail ?? product?.image ?? product?.images?.[0];
                const href = product?.slug
                  ? "/products/" + product.slug
                  : "/categories";
                const badge = getDiscountLabel({
                  ...product,
                  price: Number(saleValue),
                  compareAtPrice: Number(originalValue),
                });
                const category =
                  typeof product.category === "string"
                    ? product.category
                    : product.category?.name;

                return (
                  <article
                    key={id ?? name}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-rose-200 hover:shadow-xl"
                  >
                    <Link to={href} className="block w-full text-left">
                      <div className="relative h-56 bg-slate-100 p-3 sm:h-60">
                        <span className="absolute left-3 top-3 z-10 rounded-full bg-slate-950 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-white shadow-lg">
                          Flashsale
                        </span>
                        {badge ? (
                          <span className="absolute right-3 top-3 z-10 rounded-full bg-rose-500 px-3 py-1 text-xs font-black text-white shadow-lg">
                            {badge}
                          </span>
                        ) : null}
                        {image ? (
                          <img
                            src={image}
                            alt={name}
                            className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-sm text-slate-400">
                            Không có ảnh
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="line-clamp-2 min-h-[3rem] text-lg font-semibold text-slate-900">
                          {name}
                        </h3>
                        <div className="mt-2 flex items-end gap-2">
                          <p className="text-xl font-black text-rose-600">
                            {formatPrice(saleValue)}
                          </p>
                          {Number(originalValue) > Number(saleValue) ? (
                            <p className="pb-0.5 text-sm font-semibold text-slate-400 line-through">
                              {formatPrice(originalValue)}
                            </p>
                          ) : null}
                        </div>
                        {renderRating(product)}
                        {category ? (
                          <span className="mt-3 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                            {category}
                          </span>
                        ) : null}
                      </div>
                    </Link>
                    <div className="px-4 pb-4">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        className="inline-flex w-full cursor-pointer justify-center rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-600"
                      >
                        Thêm vào giỏ
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}
        <section className="mt-12">
          <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <h2 className="text-3xl font-bold">Sản phẩm nổi bật</h2>
              <p className="mt-2 text-slate-500">
                Các sản phẩm nổi bật trong tuần
              </p>
            </div>
            <Link
              to="/categories"
              className="hidden rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-primary hover:text-primary sm:inline-flex"
            >
              Xem tất cả
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white"
                >
                  <div className="h-56 bg-slate-100 sm:h-60" />
                  <div className="space-y-3 p-4">
                    <div className="h-4 w-3/4 rounded bg-slate-100" />
                    <div className="h-4 w-1/2 rounded bg-slate-100" />
                    <div className="h-10 rounded-full bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-slate-500">
              Chưa có sản phẩm nổi bật nào để hiển thị.
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {products.map((product: ProductItem) => {
                const id = product?._id ?? product?.id;
                const name = product?.name ?? product?.title ?? "Sản phẩm";
                const price = formatPrice(
                  product?.price ?? product?.salePrice ?? product?.regularPrice,
                );
                const image =
                  product?.thumbnail ?? product?.image ?? product?.images?.[0];
                const badge = getDiscountLabel(product);
                const href = product?.slug
                  ? `/products/${product.slug}`
                  : "/categories";

                return (
                  <article
                    key={id ?? name}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <Link to={href} className="block w-full text-left">
                      <div className="relative h-56 bg-slate-100 p-3 sm:h-60">
                        {badge ? (
                          <span className="absolute left-3 top-3 z-10 rounded-full bg-rose-500 px-3 py-1 text-xs font-semibold text-white shadow-lg">
                            {badge}
                          </span>
                        ) : null}
                        {image ? (
                          <img
                            src={image}
                            alt={name}
                            className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-sm text-slate-400">
                            Không có ảnh
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="line-clamp-2 min-h-[3rem] text-lg font-semibold">
                          {name}
                        </h3>
                        {renderRating(product)}
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="font-bold text-slate-900">{price}</p>
                          {product?.category ? (
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                              {typeof product.category === "string"
                                ? product.category
                                : (product.category.name ?? "Danh mục")}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </Link>
                    <div className="px-4 pb-4">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        className="inline-flex w-full cursor-pointer justify-center rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition ease-in-out hover:bg-primary"
                      >
                        Thêm vào giỏ
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>{" "}
        <section className="mt-16 border-y border-slate-200 py-16">
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {(benefits.length > 0
              ? benefits
              : [
                  {
                    title: "Chất Lượng Thượng Hạng",
                    description:
                      "Cam kết 100% sản phẩm chính hãng từ các thương hiệu hàng đầu.",
                  },
                  {
                    title: "Giao Hàng Ưu Tiên",
                    description:
                      "Miễn phí giao hàng cho mọi đơn hàng trên toàn quốc.",
                  },
                  {
                    title: "Đổi Trả Linh Hoạt",
                    description:
                      "Hỗ trợ đổi trả trong vòng 30 ngày cho mọi lý do.",
                  },
                  {
                    title: "Hỗ Trợ 24/7",
                    description:
                      "Đội ngũ chuyên gia sẵn sàng tư vấn và hỗ trợ bất cứ lúc nào.",
                  },
                ]
            ).map((item, index) => {
              const icons = [ShieldCheck, Truck, RefreshCcw, Headset];
              const Icon = icons[index] ?? ShieldCheck;
              return (
                <div
                  key={`${item.title ?? "benefit"}-${index}`}
                  className="flex flex-col items-center px-6 py-8 text-center"
                >
                  <Icon className="mb-4 size-11 text-primary" />
                  <h3 className="mb-2 text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
        <footer className="relative left-1/2 right-1/2 mt-0 w-screen -ml-[50vw] -mr-[50vw] bg-slate-950 text-white">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-16 md:grid-cols-2 xl:grid-cols-4 lg:px-12">
            <div>
              <div className="text-4xl font-black tracking-tight text-white">
                LUXE
              </div>
              <p className="mt-4 max-w-sm leading-7 text-slate-300">
                Định nghĩa lại phong cách sống thượng lưu thông qua những trải
                nghiệm mua sắm tinh tế và sản phẩm đẳng cấp thế giới.
              </p>
              <div className="mt-6 flex gap-3">
                <a
                  href="#"
                  className="grid size-9 place-items-center rounded-full border border-white/20 text-xs font-semibold text-white transition hover:border-primary hover:bg-primary"
                  aria-label="Facebook"
                >
                  FB
                </a>
                <a
                  href="#"
                  className="grid size-9 place-items-center rounded-full border border-white/20 text-xs font-semibold text-white transition hover:border-primary hover:bg-primary"
                  aria-label="Instagram"
                >
                  IG
                </a>
                <a
                  href="#"
                  className="grid size-9 place-items-center rounded-full border border-white/20 text-xs font-semibold text-white transition hover:border-primary hover:bg-primary"
                  aria-label="LinkedIn"
                >
                  LN
                </a>
              </div>
            </div>
            <div>
              <h4 className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-primary">
                Sản Phẩm
              </h4>
              <ul className="space-y-3 text-sm text-slate-300">
                <li>
                  <a href="#" className="transition hover:text-white">
                    Quần áo nam
                  </a>
                </li>
                <li>
                  <a href="#" className="transition hover:text-white">
                    Quần áo nữ
                  </a>
                </li>
                <li>
                  <a href="#" className="transition hover:text-white">
                    Phụ kiện
                  </a>
                </li>
                <li>
                  <a href="#" className="transition hover:text-white">
                    Sản phẩm mới
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-primary">
                Công Ty
              </h4>
              <ul className="space-y-3 text-sm text-slate-300">
                <li>
                  <a href="#" className="transition hover:text-white">
                    Về chúng tôi
                  </a>
                </li>
                <li>
                  <a href="#" className="transition hover:text-white">
                    Liên hệ
                  </a>
                </li>
                <li>
                  <a href="#" className="transition hover:text-white">
                    Hỗ trợ khách hàng
                  </a>
                </li>
                <li>
                  <a href="#" className="transition hover:text-white">
                    Chính sách bảo mật
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-primary">
                Bản Tin
              </h4>
              <p className="mb-4 text-sm leading-7 text-slate-300">
                Đăng ký để nhận ưu đãi độc quyền và thông tin bộ sưu tập mới.
              </p>
              <form className="flex gap-2">
                <div className="flex w-full items-center rounded-lg border border-white/10 bg-white/5 px-3">
                  <Mail className="size-4 text-slate-400" />
                  <input
                    className="w-full bg-transparent px-3 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                    placeholder="Email của bạn"
                    type="email"
                  />
                </div>
                <button className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary/90">
                  Gửi
                </button>
              </form>
            </div>
          </div>
          <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-slate-400 lg:px-12">
            © 2024 LUXE Premium Commerce. All rights reserved.
          </div>
        </footer>
      </main>
    </div>
  );
}
