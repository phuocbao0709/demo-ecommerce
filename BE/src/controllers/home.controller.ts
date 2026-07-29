import { Request, Response } from 'express';
import { BannerModel } from '../models/banner.model';
import { ProductModel } from '../models/product.model';
import { getPurchaseRatings, type PurchaseRating } from '../services/product-rating.service';

const defaultHeroImage =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAoR8ZEPitUe8QbDfSRyS-k-EQWhrl1ZdfNpNFqq7fjfS4ufG0sUup57ZduFAO6BXWI82tmknbdsqjEoMSovIAI3rPNpvywxvWv3t1sOi1HarlHOp442ZTyMV4TpT9ai1DAPOzwxm_r9Kl2-qIq3Bqc-P57fZH4-cVYnQSI9LyVs7NTt3mLwQNhys73dKXt9nCaHfzRoTyIuPkzdD2XHZyzMzBjbtVdnv8GOdM-hmXP4DE6arqIc_lBtu267l0rsGilqoWiPF3cg4o';

const toPublicProduct = (product: any, purchaseRating?: PurchaseRating) => ({
  id: product._id,
  name: product.name,
  slug: product.slug,
  description: product.description,
  price: product.price,
  compareAtPrice: product.compareAtPrice,
  discountPercent: product.discountPercent,
  image: product.images?.[0] ?? '',
  images: product.images ?? [],
  category: product.category,
  brand: product.brand,
  rating: product.rating,
  reviewCount: product.reviewCount,
  isNew: product.isNewProduct ?? product.isNew,
  isFlashSale: product.isFlashSale,
  flashSalePrice: product.flashSalePrice,
  flashSaleStartsAt: product.flashSaleStartsAt,
  flashSaleEndsAt: product.flashSaleEndsAt,
  stock: product.stock,
  tags: product.tags ?? []
});

export const getHomePageData = async (_req: Request, res: Response) => {
  const now = new Date();
  const [featuredProducts, flashSaleProducts, banners, categoryProducts] = await Promise.all([
    ProductModel.find({ active: true }).sort({ createdAt: -1 }).limit(8).lean(),
    ProductModel.find({
      active: true,
      isFlashSale: true,
      $and: [
        { $or: [{ flashSaleStartsAt: { $exists: false } }, { flashSaleStartsAt: { $lte: now } }] },
        { $or: [{ flashSaleEndsAt: { $exists: false } }, { flashSaleEndsAt: { $gte: now } }] }
      ]
    })
      .sort({ flashSaleEndsAt: 1, discountPercent: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    BannerModel.find({ active: true }).sort({ order: 1, createdAt: -1 }).lean(),
    ProductModel.find({ active: true }).sort({ createdAt: -1 }).lean()
  ]);

  const allProductIds = [...featuredProducts, ...flashSaleProducts, ...categoryProducts].map((product) => product._id);
  const purchaseRatings = await getPurchaseRatings(allProductIds);
  const mapProduct = (product: any) => toPublicProduct(product, purchaseRatings.get(String(product._id)));

  const categoriesMap = new Map<string, { name: string; count: number; href: string }>();
  for (const product of categoryProducts.map(mapProduct)) {
    const name = String(product.category ?? 'Danh mục');
    const current = categoriesMap.get(name);
    if (current) {
      current.count += 1;
    } else {
      categoriesMap.set(name, {
        name,
        count: 1,
        href: `/categories?category=${encodeURIComponent(name)}`
      });
    }
  }

  return res.json({
    hero: {
      title: 'Kỷ Nguyên Mới Của Sự Sang Trọng',
      description:
        'Khám phá bộ sưu tập Thu-Đông 2024 với những thiết kế độc bản, kết hợp giữa nghệ thuật thủ công truyền thống và phong cách hiện đại.',
      ctaPrimary: 'Xem Bộ Sưu Tập',
      ctaSecondary: 'Khám Phá Thêm',
      image: banners[0]?.imageUrl ?? defaultHeroImage
    },
    banners: banners.map((banner) => ({
      id: banner._id,
      imageUrl: banner.imageUrl,
      order: banner.order
    })),
    navigation: [
      { label: 'Trang chủ', href: '/' },
      { label: 'Sản phẩm', href: '/categories' },
      { label: 'Bộ sưu tập', href: '/collections' },
      { label: 'Giảm giá', href: '/sale' }
    ],
    featuredProducts: featuredProducts.map(mapProduct),
    flashSaleProducts: flashSaleProducts.map(mapProduct),
    categories: Array.from(categoriesMap.values()),
    benefits: [
      { title: 'Chất Lượng Thượng Hạng', description: 'Cam kết 100% sản phẩm chính hãng từ các thương hiệu hàng đầu.' },
      { title: 'Giao Hàng Ưu Tiên', description: 'Miễn phí giao hàng cho mọi đơn hàng trên toàn quốc.' },
      { title: 'Đổi Trả Linh Hoạt', description: 'Hỗ trợ đổi trả trong vòng 30 ngày cho mọi lý do.' },
      { title: 'Hỗ Trợ 24/7', description: 'Đội ngũ chuyên gia sẵn sàng tư vấn và hỗ trợ bất cứ lúc nào.' }
    ],
    footer: {
      copyright: '© 2024 LUXE Premium Commerce. All rights reserved.'
    }
  });
};








