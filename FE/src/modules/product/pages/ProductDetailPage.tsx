import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Camera, ChevronRight, Cpu, Droplets, Gem, Heart, MonitorSmartphone, ShoppingCart, Star, Truck, Usb } from "lucide-react";
import { cartApi } from "@/modules/cart/api/cart.api";
import { productApi } from "@/modules/product/api/product.api";
import { reviewApi } from "@/modules/review/api/review.api";
import { StoreHeader } from "@/shared/components/layout/StoreHeader";

type ProductReview = {
  id: string;
  rating: number;
  content: string;
  createdAt: string;
  customerName: string;
};

type ProductDetail = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  compareAtPrice?: number;
  discountPercent?: number;
  images: string[];
  image: string;
  category: string;
  brand?: string;
  sku?: string;
  stock: number;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isNew: boolean;
  tags: string[];
  active: boolean;
  reviews?: ProductReview[];
};

const colorOptions = [
  { name: "Natural Titanium", className: "bg-[#b9b2a2]" },
  { name: "Black Titanium", className: "bg-[#252a2d]" },
  { name: "White Titanium", className: "bg-[#f1f2ec]" },
  { name: "Blue Titanium", className: "bg-[#3d4656]" },
];

const storageOptions = [
  { label: "128GB", multiplier: 1 },
  { label: "256GB", multiplier: 1.1 },
  { label: "512GB", multiplier: 1.31 },
  { label: "1TB", multiplier: 1.52 },
];


const formatMoney = (value: number) => new Intl.NumberFormat("vi-VN").format(Math.round(value / 1000) * 1000) + "đ";

export const ProductDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingToCart, setAddingToCart] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedStorage, setSelectedStorage] = useState(0);

  useEffect(() => {
    const run = async () => {
      if (!slug) {
        setError("Không tìm thấy sản phẩm");
        setLoading(false);
        return;
      }

      try {
        const response = await productApi.getBySlug(slug);
        const productData = response.data as ProductDetail;
        let reviews = productData.reviews ?? [];

        if (!reviews.length) {
          try {
            reviews = (await reviewApi.listByProduct(productData.slug)).data?.items ?? [];
          } catch {
            reviews = [];
          }
        }

        setProduct({ ...productData, reviews } as ProductDetail);
      } catch {
        setError("Không tìm thấy sản phẩm");
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [slug]);

  const gallery = useMemo(() => {
    if (!product) return [];
    const images = [product.image, ...(product.images ?? [])].filter(Boolean);
    return Array.from(new Set(images));
  }, [product]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f5f5f7] px-5 py-10 font-sans text-[#1d1d1f]">
        <div className="mx-auto max-w-6xl rounded-lg bg-white p-8 text-sm font-medium shadow-sm">Đang tải...</div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="min-h-screen bg-[#f5f5f7] px-5 py-10 font-sans text-[#1d1d1f]">
        <div className="mx-auto max-w-6xl rounded-lg bg-white p-8">
          <p className="mb-4 text-lg font-semibold">Sản phẩm không tồn tại</p>
          <Link to="/" className="text-sm font-semibold text-[#0066cc] hover:underline">Quay về trang chủ</Link>
        </div>
      </main>
    );
  }

  const selectedImage = gallery[activeImageIndex] ?? product.image;
  const selectedPrice = product.price * storageOptions[selectedStorage].multiplier;
  const productReviews = product.reviews ?? [];
  const reviewAverage = productReviews.length > 0
    ? productReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / productReviews.length
    : 0;
  const category = product.category || "Store";
  const rating = reviewAverage || product.rating || 0;
  const reviewCount = productReviews.length || product.reviewCount || 0;
  const techSpecs = [
    { icon: Cpu, label: "Chipset", title: product.tags?.[0] ?? "A17 Pro", description: "GPU 6 lõi, CPU 6 lõi mới nhất" },
    { icon: MonitorSmartphone, label: "Màn hình", title: "6.1 inch Super Retina XDR", description: "Công nghệ OLED với ProMotion 120Hz" },
    { icon: Camera, label: "Camera", title: "48MP Pro System", description: "Telephoto 3x, Ultra Wide & Macro" },
    { icon: Usb, label: "Kết nối", title: "USB-C (USB 3)", description: "Tốc độ truyền dữ liệu lên đến 10Gb/s" },
    { icon: Gem, label: "Chất liệu", title: product.brand ?? "Titanium cấp hàng không", description: "Bền bỉ, nhẹ hơn và tản nhiệt tốt hơn" },
    { icon: Droplets, label: "Kháng nước", title: product.stock > 0 ? "Còn hàng" : "Tạm hết hàng", description: `SKU ${product.sku ?? "đang cập nhật"}` },
  ];

  const handleAddToCart = async () => {
    if (addingToCart) return;
    setAddingToCart(true);
    try {
      await cartApi.addItem({ productId: product.id, quantity: 1 });
      navigate("/cart");
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f5f5f7] font-sans text-[#1d1d1f]">
      <StoreHeader />

      <div className="mx-auto max-w-6xl px-5 py-8">
        <div className="mb-8 flex items-center gap-2 text-xs text-[#424245]">
          <Link to="/">Store</Link><ChevronRight className="size-3" />
          <Link to="/categories">{category}</Link><ChevronRight className="size-3" />
          <span className="font-medium text-[#1d1d1f]">{product.name}</span>
        </div>

        <section className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-start">
          <div className="rounded-lg bg-[#f2f2f4] p-6">
            <div className="flex h-[360px] items-center justify-center md:h-[520px]">
              {selectedImage ? <img src={selectedImage} alt={product.name} className="max-h-full w-full object-contain" /> : <div className="text-sm text-[#86868b]">Không có ảnh</div>}
            </div>
            {gallery.length > 1 ? (
              <div className="mt-4 flex justify-center gap-2">
                {gallery.map((image, index) => (
                  <button key={image} type="button" onClick={() => setActiveImageIndex(index)} className={`size-2 rounded-full ${index === activeImageIndex ? "bg-[#0066cc]" : "bg-[#c7c7cc]"}`} aria-label={`Ảnh ${index + 1}`} />
                ))}
              </div>
            ) : null}
          </div>

          <div className="pt-1">
            {product.isNew ? <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#0066cc]">New</p> : null}
            <h1 className="text-5xl font-semibold tracking-normal text-[#1d1d1f] md:text-6xl">{product.name}</h1>
            <div className="mt-5 flex items-center gap-3 text-sm">
              <span className="flex text-[#f5b400]">{Array.from({ length: 5 }).map((_, index) => <Star key={index} className="size-4 fill-current" />)}</span>
              <span>{rating.toFixed(1)} ({reviewCount.toLocaleString("vi-VN")} reviews)</span>
            </div>

            <div className="my-8 border-t border-[#d2d2d7] pt-6">
              <p className="text-3xl font-semibold">{formatMoney(selectedPrice)}</p>
              <p className="mt-2 text-sm text-[#424245]">Hoặc trả góp chỉ từ {formatMoney(selectedPrice / 24)}/tháng trong 24 tháng</p>
            </div>

            <div className="border-t border-[#d2d2d7] pt-6">
              <p className="text-sm uppercase tracking-[0.18em]">Màu sắc: <span className="font-medium tracking-[0.16em] text-[#424245]">{colorOptions[selectedColor].name}</span></p>
              <div className="mt-4 flex gap-3">
                {colorOptions.map((color, index) => (
                  <button key={color.name} type="button" onClick={() => setSelectedColor(index)} className={`grid size-11 place-items-center rounded-full border ${selectedColor === index ? "border-[#0066cc]" : "border-[#c7c7cc]"}`} aria-label={color.name}>
                    <span className={`size-9 rounded-full border border-black/10 ${color.className}`} />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-7">
              <p className="text-sm uppercase tracking-[0.18em]">Dung lượng:</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {storageOptions.map((storage, index) => (
                  <button key={storage.label} type="button" onClick={() => setSelectedStorage(index)} className={`rounded-lg border px-4 py-4 text-center transition ${selectedStorage === index ? "border-[#0066cc] bg-[#eaf2ff]" : "border-[#c7c7cc] bg-transparent hover:border-[#86868b]"}`}>
                    <span className="block font-semibold">{storage.label}</span>
                    <span className="mt-1 block text-xs text-[#424245]">{formatMoney(product.price * storage.multiplier)}</span>
                  </button>
                ))}
              </div>
            </div>

            <button type="button" onClick={handleAddToCart} disabled={addingToCart || product.stock <= 0} className="mt-10 flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-[#0071e3] px-6 text-base font-medium text-white shadow-xl shadow-[#0071e3]/20 transition hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:bg-[#86868b]">
              <ShoppingCart className="size-5" />{addingToCart ? "Đang thêm..." : product.stock > 0 ? "Mua ngay" : "Tạm hết hàng"}
            </button>
            <button type="button" className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[#d2d2d7] bg-white text-sm font-medium text-[#1d1d1f]"><Heart className="size-4" />Yêu thích</button>
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-[#424245]"><Truck className="size-4" />Miễn phí vận chuyển toàn quốc</p>
          </div>
        </section>

        <section className="mt-20">
          <h2 className="text-3xl font-semibold">Thông số kỹ thuật</h2>
          <div className="mt-6 grid gap-x-16 gap-y-10 border-t border-[#d2d2d7] pt-8 sm:grid-cols-2 lg:grid-cols-3">
            {techSpecs.map((spec) => {
              const Icon = spec.icon;
              return (
                <div key={spec.label}>
                  <Icon className="mb-4 size-6 text-[#0066cc]" />
                  <p className="text-xs uppercase tracking-[0.16em] text-[#424245]">{spec.label}</p>
                  <h3 className="mt-2 text-lg font-semibold">{spec.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#6e6e73]">{spec.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-semibold">Đánh giá từ khách hàng</h2>
              <div className="mt-4 flex items-center gap-4"><span className="text-4xl font-semibold">{rating.toFixed(1)}</span><span className="flex text-[#f5b400]">{Array.from({ length: 5 }).map((_, index) => <Star key={index} className="size-5 fill-current" />)}</span><span className="text-sm text-[#6e6e73]">Dựa trên {reviewCount.toLocaleString("vi-VN")} đánh giá thực tế</span></div>
            </div>
            <Link to="/categories" className="text-sm font-semibold text-[#0066cc]">Xem tất cả đánh giá</Link>
          </div>
          {productReviews.length > 0 ? (
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              {productReviews.map((review) => (
                <article key={review.id} className="rounded-lg bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold">{review.customerName}</h3>
                      <p className="mt-1 text-xs text-[#6e6e73]">Đã mua hàng - {new Date(review.createdAt).toLocaleDateString("vi-VN")}</p>
                    </div>
                    <span className="flex text-[#f5b400]">{Array.from({ length: 5 }).map((_, index) => <Star key={index} className={`size-3 ${index < Math.round(review.rating) ? "fill-current" : "fill-none text-slate-300"}`} />)}</span>
                  </div>
                  <p className="mt-5 text-base italic leading-7 text-[#1d1d1f]">“{review.content}”</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-lg border border-dashed border-[#d2d2d7] bg-white p-8 text-center text-sm font-medium text-[#6e6e73]">Chưa có đánh giá nào cho sản phẩm này.</div>
          )}
        </section>
      </div>

      <footer className="mt-20 bg-[#eeeeef]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_0.6fr_0.6fr_0.6fr]">
          <div><h3 className="font-semibold">{product.brand ?? "Apple"}</h3><p className="mt-5 max-w-sm text-sm leading-7 text-[#6e6e73]">Khám phá thế giới sáng tạo và công nghệ đỉnh cao cùng trải nghiệm dịch vụ chăm sóc khách hàng hàng đầu.</p></div>
          <div><h4 className="font-semibold">Sản phẩm</h4><div className="mt-4 space-y-3 text-sm text-[#424245]"><p>iPhone</p><p>Mac</p><p>iPad</p></div></div>
          <div><h4 className="font-semibold">Dịch vụ</h4><div className="mt-4 space-y-3 text-sm text-[#424245]"><p>Apple Music</p><p>iCloud</p><p>App Store</p></div></div>
          <div><h4 className="font-semibold">Hỗ trợ</h4><div className="mt-4 space-y-3 text-sm text-[#424245]"><p>Bảo hành</p><p>Cộng đồng</p><p>Liên hệ</p></div></div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col gap-4 border-t border-[#d2d2d7] px-5 py-6 text-xs text-[#424245] sm:flex-row sm:items-center sm:justify-between"><p>Copyright © 2024 {product.brand ?? "Apple"} Inc. All rights reserved.</p><div className="flex flex-wrap gap-5 underline"><span>Privacy Policy</span><span>Terms of Use</span><span>Sales and Refunds</span><span>Legal</span><span>Site Map</span></div></div>
      </footer>
    </main>
  );
};












