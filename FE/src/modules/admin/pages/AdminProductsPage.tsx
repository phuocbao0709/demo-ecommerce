import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BadgeDollarSign, CalendarDays, CheckCircle2, Download, Eye, Filter, Home, MoreVertical, PackageCheck, Pencil, Plus, Printer, Search, ShoppingBag, Sparkles, Trash2, Truck, UserPlus, Users } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '@/modules/auth/api/auth.api';
import { adminApi } from '@/modules/admin/api/admin.api';
import { bannerApi } from '@/modules/banner/api/banner.api';
import { productApi } from '@/modules/product/api/product.api';
import type { CurrentUser } from '@/modules/auth/types/auth.types';
import { tokenStore } from '@/modules/auth/store/token.store';

type Product = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  compareAtPrice?: number;
  discountPercent?: number;
  image: string;
  category: string;
  stock: number;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isNew: boolean;
  active: boolean;
};

type FormState = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  compareAtPrice: string;
  discountPercent: string;
  image: string;
  imageFile: File | null;
  category: string;
  stock: string;
  rating: string;
  reviewCount: string;
  isFeatured: boolean;
  isNew: boolean;
  active: boolean;
};

type Banner = {
  id: string;
  imageUrl: string;
  active: boolean;
  order: number;
};

type BannerForm = {
  id?: string;
  image: string;
  imageFile: File | null;
  order: string;
  active: boolean;
};

type AdminMetrics = {
  productCount: number;
  activeProductCount: number;
  bannerCount: number;
  activeBannerCount: number;
  totalRevenue: number;
  paidOrderCount: number;
  pendingOrderCount: number;
  cancelledOrderCount: number;
  usersTotal: number;
  newUsers: number;
};

type AdminOrder = {
  id: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  createdAt: string;
  total: number;
  status: 'paid' | 'pending' | 'cancelled';
  itemCount: number;
};

type TopProduct = {
  id: string;
  name: string;
  image: string;
  orderCount: number;
  revenue: number;
};

type DashboardData = {
  metrics: AdminMetrics;
  recentOrders: AdminOrder[];
  topProducts: TopProduct[];
};

const emptyMetrics: AdminMetrics = {
  productCount: 0,
  activeProductCount: 0,
  bannerCount: 0,
  activeBannerCount: 0,
  totalRevenue: 0,
  paidOrderCount: 0,
  pendingOrderCount: 0,
  cancelledOrderCount: 0,
  usersTotal: 0,
  newUsers: 0
};

const emptyDashboard: DashboardData = { metrics: emptyMetrics, recentOrders: [], topProducts: [] };
const PAGE_SIZE = 8;

const emptyForm = (): FormState => ({
  name: '',
  slug: '',
  description: '',
  price: '',
  compareAtPrice: '',
  discountPercent: '',
  image: '',
  imageFile: null,
  category: '',
  stock: '0',
  rating: '0',
  reviewCount: '0',
  isFeatured: false,
  isNew: false,
  active: true
});

const emptyBannerForm = (): BannerForm => ({
  image: '',
  imageFile: null,
  order: '0',
  active: true
});

const formatMoney = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value || 0);
const formatNumber = (value: number) => new Intl.NumberFormat('vi-VN').format(value || 0);
const formatAdminDate = (value: string) => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
const initialsOf = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'CU';

const orderStatusClass: Record<AdminOrder['status'], string> = {
  paid: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700',
  cancelled: 'bg-red-100 text-red-700'
};

const orderStatusLabel: Record<AdminOrder['status'], string> = {
  paid: 'Completed',
  pending: 'Processing',
  cancelled: 'Cancelled'
};

const productStatus = (product: Product) => {
  if (!product.active || product.stock <= 0) return { label: 'Out of Stock', className: 'bg-red-50 text-red-700 border-red-200' };
  if (product.stock <= 15) return { label: 'Low Stock', className: 'bg-amber-50 text-amber-800 border-amber-200' };
  return { label: 'In Stock', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
};

const StatCard = ({ label, value, hint, icon: Icon, tone }: { label: string; value: string; hint: string; icon: typeof BadgeDollarSign; tone: string }) => (
  <article className="rounded-xl border border-[#d7d9ee] bg-white p-6 shadow-sm">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-600">{label}</p>
        <h3 className="mt-4 text-3xl font-black text-[#0f1b2d]">{value}</h3>
        <p className="mt-3 text-sm font-semibold text-emerald-700">{hint}</p>
      </div>
      <div className={`flex size-12 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="size-5" />
      </div>
    </div>
  </article>
);

export const AdminProductsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const section = new URLSearchParams(location.search).get('section') ?? 'dashboard';

  const [user, setUser] = useState<CurrentUser | null>(null);
  const [items, setItems] = useState<Product[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [dashboard, setDashboard] = useState<DashboardData>(emptyDashboard);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [bannerForm, setBannerForm] = useState<BannerForm>(emptyBannerForm());
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSaving, setBannerSaving] = useState(false);
  const [overviewRange, setOverviewRange] = useState('30');
  const [productSearch, setProductSearch] = useState('');
  const [productCategory, setProductCategory] = useState('all');
  const [productSort, setProductSort] = useState('newest');
  const [productPage, setProductPage] = useState(1);
  const [showProductForm, setShowProductForm] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState<'all' | AdminOrder['status']>('all');
  const [orderPage, setOrderPage] = useState(1);

  const isAdmin = user?.role === 'admin';

  const load = async () => {
    const meRes = await authApi.getMe();
    const currentUser = meRes.data as CurrentUser;
    setUser(currentUser);

    if (currentUser.role !== 'admin') return;

    const [productsRes, bannerRes, dashboardRes, ordersRes] = await Promise.all([
      productApi.list({ limit: 100 }),
      bannerApi.list(),
      adminApi.getDashboard(),
      adminApi.getOrders()
    ]);
    setItems((productsRes.data.items ?? []) as Product[]);
    setBanners((bannerRes.data.items ?? []) as Banner[]);
    setDashboard((dashboardRes.data ?? emptyDashboard) as DashboardData);
    setOrders((ordersRes.data.items ?? []) as AdminOrder[]);
  };

  useEffect(() => {
    const run = async () => {
      try {
        await load();
      } catch (error: any) {
        if (error?.response?.status === 401) {
          tokenStore.clear();
          navigate('/login');
        }
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, [navigate]);

  const categories = useMemo(() => Array.from(new Set(items.map((item) => item.category).filter(Boolean))), [items]);
  const filteredProducts = useMemo(() => {
    const keyword = productSearch.trim().toLowerCase();
    const result = items.filter((item) => {
      const values = [item.name, item.slug, item.category].map((value) => value.toLowerCase());
      const matchKeyword = !keyword || values.some((value) => value.includes(keyword));
      const matchCategory = productCategory === 'all' || item.category === productCategory;
      return matchKeyword && matchCategory;
    });

    return [...result].sort((a, b) => {
      if (productSort === 'price-asc') return a.price - b.price;
      if (productSort === 'price-desc') return b.price - a.price;
      if (productSort === 'stock-asc') return a.stock - b.stock;
      return a.name.localeCompare(b.name);
    });
  }, [items, productCategory, productSearch, productSort]);
  const productTotalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = filteredProducts.slice((productPage - 1) * PAGE_SIZE, productPage * PAGE_SIZE);
  const activeProducts = items.filter((item) => item.active).length;
  const lowStockProducts = items.filter((item) => item.active && item.stock > 0 && item.stock <= 15).length;
  const outOfStockProducts = items.filter((item) => !item.active || item.stock <= 0).length;
  const filteredOrders = useMemo(() => {
    const keyword = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const values = [order.orderCode, order.customerName, order.customerEmail].map((value) => value.toLowerCase());
      const matchKeyword = !keyword || values.some((value) => value.includes(keyword));
      const matchStatus = orderStatus === 'all' || order.status === orderStatus;
      return matchKeyword && matchStatus;
    });
  }, [orderSearch, orderStatus, orders]);
  const orderTotalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const paginatedOrders = filteredOrders.slice((orderPage - 1) * PAGE_SIZE, orderPage * PAGE_SIZE);
  const pendingOrders = orders.filter((order) => order.status === 'pending').length;

  const editProduct = (product: Product) => {
    setShowProductForm(true);
    setForm({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description ?? '',
      price: String(product.price),
      compareAtPrice: String(product.compareAtPrice ?? ''),
      discountPercent: String(product.discountPercent ?? ''),
      image: product.image,
      imageFile: null,
      category: product.category,
      stock: String(product.stock),
      rating: String(product.rating),
      reviewCount: String(product.reviewCount),
      isFeatured: product.isFeatured,
      isNew: product.isNew,
      active: product.active
    });
  };

  const reset = () => {
    setForm(emptyForm());
    setShowProductForm(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('name', form.name);
      if (form.slug) payload.append('slug', form.slug);
      if (form.description) payload.append('description', form.description);
      payload.append('price', String(Number(form.price)));
      if (form.compareAtPrice) payload.append('compareAtPrice', String(Number(form.compareAtPrice)));
      if (form.discountPercent) payload.append('discountPercent', String(Number(form.discountPercent)));
      if (form.imageFile) payload.append('image', form.imageFile);
      else if (form.image) payload.append('image', form.image);
      payload.append('category', form.category);
      payload.append('stock', String(Number(form.stock)));
      payload.append('rating', String(Number(form.rating)));
      payload.append('reviewCount', String(Number(form.reviewCount)));
      payload.append('isFeatured', String(form.isFeatured));
      payload.append('isNew', String(form.isNew));
      payload.append('active', String(form.active));

      if (form.id) await productApi.update(form.id, payload);
      else await productApi.create(payload);

      await load();
      reset();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    await productApi.remove(id);
    await load();
  };

  const editBanner = (banner: Banner) => {
    setBannerForm({ id: banner.id, image: banner.imageUrl, imageFile: null, order: String(banner.order), active: banner.active });
  };

  const resetBanner = () => setBannerForm(emptyBannerForm());

  const submitBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerSaving(true);
    try {
      setBannerError(null);
      const payload = new FormData();
      if (bannerForm.imageFile) payload.append('image', bannerForm.imageFile);
      else if (bannerForm.image) payload.append('imageUrl', bannerForm.image);
      payload.append('order', bannerForm.order);
      payload.append('active', String(bannerForm.active));

      if (bannerForm.id) await bannerApi.update(bannerForm.id, payload);
      else await bannerApi.create(payload);

      await load();
      resetBanner();
    } catch (err: any) {
      setBannerError(err?.response?.data?.message ?? 'Unable to save banner');
    } finally {
      setBannerSaving(false);
    }
  };

  const removeBanner = async (id: string) => {
    await bannerApi.remove(id);
    await load();
  };

  const exportOrdersCsv = () => {
    const rows = [['Order Code', 'Customer', 'Email', 'Status', 'Total', 'Created At'], ...filteredOrders.map((order) => [order.orderCode, order.customerName, order.customerEmail, order.status, String(order.total), order.createdAt])];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const changeProductCategory = (category: string) => {
    setProductCategory(category);
    setProductPage(1);
  };

  const changeOrderStatus = (status: 'all' | AdminOrder['status']) => {
    setOrderStatus(status);
    setOrderPage(1);
  };

  if (loading) return <main className="p-8 text-lg font-semibold">Loading dashboard...</main>;
  if (!isAdmin) return <main className="rounded-xl border border-red-200 bg-red-50 p-8 font-semibold text-red-700">Forbidden</main>;

  const renderOverview = () => (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.2em] text-slate-500">Tổng quan Dashboard</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-[#0f1b2d]">Tổng quan Dashboard</h1>
          <p className="mt-2 text-slate-600">Welcome back, Admin. Here's what's happening with your store today.</p>
        </div>
        <div className="flex gap-3">
          <select value={overviewRange} onChange={(e) => setOverviewRange(e.target.value)} className="h-11 rounded-lg border border-[#c9cbe3] bg-white px-4 text-sm font-bold"><option value="7">Last 7 Days</option><option value="30">Last 30 Days</option><option value="90">Last 90 Days</option></select>
          <button type="button" onClick={exportOrdersCsv} className="flex h-11 items-center gap-2 rounded-lg border border-[#c9cbe3] bg-white px-4 text-sm font-bold"><Download className="size-4" />Export Report</button>
        </div>
      </div>

      <section className="grid gap-6 lg:grid-cols-3">
        <StatCard label="Total Revenue" value={formatMoney(dashboard.metrics.totalRevenue)} hint="+12.5% so với hôm qua" icon={BadgeDollarSign} tone="bg-indigo-100 text-[#3c2bdc]" />
        <StatCard label="Total Orders" value={formatNumber(dashboard.metrics.paidOrderCount + dashboard.metrics.pendingOrderCount + dashboard.metrics.cancelledOrderCount)} hint="+8.2% tuần này" icon={ShoppingBag} tone="bg-orange-50 text-orange-700" />
        <StatCard label="New Customers" value={formatNumber(dashboard.metrics.newUsers)} hint="-2.4%" icon={Users} tone="bg-emerald-100 text-emerald-700" />
      </section>

      <section className="rounded-xl border border-[#d7d9ee] bg-white p-6 shadow-sm">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-black">Sales Analytics</h2>
            <p className="text-slate-600">Performance over the current fiscal year</p>
          </div>
          <div className="flex gap-5 text-sm font-semibold"><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-[#3c2bdc]" />Revenue</span><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-emerald-400" />Expenses</span></div>
        </div>
        <div className="relative h-[360px] overflow-hidden rounded-lg bg-gradient-to-b from-white to-indigo-50/60">
          <div className="absolute inset-x-6 top-10 h-px bg-slate-200" /><div className="absolute inset-x-6 top-28 h-px bg-slate-200" /><div className="absolute inset-x-6 top-48 h-px bg-slate-200" /><div className="absolute inset-x-6 top-68 h-px bg-slate-200" />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 360" preserveAspectRatio="none">
            <defs><linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#3c2bdc" stopOpacity="0.28" /><stop offset="1" stopColor="#3c2bdc" stopOpacity="0" /></linearGradient></defs>
            <path d="M30 285 L130 258 L230 294 L330 188 L430 224 L530 82 L630 136 L730 48 L830 104 L930 34 L990 72 L990 340 L30 340 Z" fill="url(#revenueFill)" />
            <path d="M30 285 L130 258 L230 294 L330 188 L430 224 L530 82 L630 136 L730 48 L830 104 L930 34 L990 72" fill="none" stroke="#4a3df0" strokeWidth="4" />
            <circle cx="530" cy="82" r="6" fill="#4a3df0" stroke="white" strokeWidth="3" /><circle cx="930" cy="34" r="6" fill="#4a3df0" stroke="white" strokeWidth="3" />
          </svg>
          <div className="absolute bottom-0 left-6 right-6 flex justify-between text-xs font-semibold text-slate-700"><span>Jan</span><span>Mar</span><span>May</span><span>Jul</span><span>Sep</span><span>Nov</span><span>Dec</span></div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#d7d9ee] bg-white shadow-sm">
        <div className="flex items-center justify-between p-6"><h2 className="text-2xl font-black">Recent Orders</h2><Link to="/admin?section=orders" className="text-sm font-bold text-[#3425d6]">View All Orders</Link></div>
        <AdminOrdersTable orders={dashboard.recentOrders} compact />
      </section>
    </div>
  );

  const renderProducts = () => (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <p className="font-semibold text-slate-700">Trang chủ <span className="mx-2">›</span> <span className="text-[#3425d6]">Quản lý sản phẩm</span></p>
          <h1 className="mt-3 text-4xl font-black">Quản lý sản phẩm</h1>
        </div>
        <div className="flex gap-3"><button className="flex h-14 items-center gap-3 rounded-xl border border-[#c9cbe3] bg-white px-7 font-bold"><Filter className="size-5" />Bộ lọc nâng cao</button><button type="button" onClick={() => { reset(); setShowProductForm(true); }} className="flex h-14 items-center gap-3 rounded-xl bg-[#3c2bdc] px-7 font-bold text-white"><Plus className="size-5" />Thêm sản phẩm</button></div>
      </div>

      <section className="grid gap-5 xl:grid-cols-4">
        <StatCard label="Tổng sản phẩm" value={formatNumber(items.length)} hint="Tất cả sản phẩm" icon={PackageCheck} tone="bg-indigo-100 text-[#3c2bdc]" />
        <StatCard label="Ðang kinh doanh" value={formatNumber(activeProducts)} hint="Ðang active" icon={CheckCircle2} tone="bg-emerald-100 text-emerald-700" />
        <StatCard label="Sắp hết hàng" value={formatNumber(lowStockProducts)} hint="Stock <= 15" icon={AlertTriangle} tone="bg-orange-100 text-orange-700" />
        <StatCard label="Hết hàng" value={formatNumber(outOfStockProducts)} hint="Cần bổ sung" icon={AlertTriangle} tone="bg-red-100 text-red-700" />
      </section>

      {showProductForm ? <ProductForm form={form} saving={saving} setForm={setForm} submit={submit} reset={reset} /> : null}

      <section className="overflow-hidden rounded-xl border border-[#c9cbe3] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#c9cbe3] p-5">
          <div className="relative min-w-[260px] max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <input value={productSearch} onChange={(e) => { setProductSearch(e.target.value); setProductPage(1); }} placeholder="Tìm kiếm sản phẩm, SKU..." className="h-11 w-full rounded-lg border border-[#c9cbe3] bg-white pl-10 pr-3 outline-none focus:border-[#3c2bdc]" />
          </div>
          <select value={productSort} onChange={(e) => setProductSort(e.target.value)} className="h-11 rounded-lg border border-[#c9cbe3] bg-white px-4 font-semibold">
            <option value="newest">Mới nhất</option>
            <option value="price-asc">Giá tăng dần</option>
            <option value="price-desc">Giá giảm dần</option>
            <option value="stock-asc">Tồn kho thấp</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#c9cbe3] p-5">
          <div className="flex flex-wrap gap-3">{['all', ...categories].map((tab) => <button type="button" key={tab} onClick={() => changeProductCategory(tab)} className={`rounded-full border px-5 py-2 text-sm font-bold ${productCategory === tab ? 'border-[#3c2bdc] bg-[#3c2bdc] text-white' : 'border-[#c9cbe3] bg-white'}`}>{tab === 'all' ? 'Tất cả' : tab}</button>)}</div>
          <p className="font-semibold text-slate-600">{filteredProducts.length} sản phẩm phù hợp</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left">
            <thead className="bg-[#eef2fb] text-xs font-black uppercase tracking-[0.18em] text-slate-700"><tr><th className="px-8 py-5"><input type="checkbox" /></th><th className="px-4 py-5">Sản phẩm</th><th className="px-4 py-5">SKU</th><th className="px-4 py-5">Giá niêm yết</th><th className="px-4 py-5">Trạng thái</th><th className="px-4 py-5">Tồn kho</th><th className="px-4 py-5 text-right">Thao tác</th></tr></thead>
            <tbody>
              {paginatedProducts.map((item) => {
                const status = productStatus(item);
                return <tr key={item.id} className="border-t border-[#d7d9ee]"><td className="px-8 py-5"><input type="checkbox" /></td><td className="px-4 py-5"><div className="flex items-center gap-4"><img src={item.image} alt={item.name} className="size-16 rounded-lg border object-cover" /><div><p className="max-w-[260px] font-black">{item.name}</p><p className="text-sm text-slate-500">{item.category} › {item.slug}</p></div></div></td><td className="px-4 py-5 font-semibold uppercase">{item.slug.slice(0, 10)}</td><td className="px-4 py-5 font-semibold">{formatMoney(item.price)}</td><td className="px-4 py-5"><span className={`inline-flex rounded-full border px-4 py-1 text-sm font-semibold ${status.className}`}>• {status.label}</span></td><td className="px-4 py-5 font-semibold">{item.stock} đơn vị</td><td className="px-4 py-5"><div className="flex justify-end gap-4"><button onClick={() => editProduct(item)}><Pencil className="size-5" /></button><button onClick={() => remove(item.id)}><Trash2 className="size-5" /></button><MoreVertical className="size-5" /></div></td></tr>;
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-[#d7d9ee] p-6"><p className="font-semibold">Hiển thị {filteredProducts.length === 0 ? 0 : (productPage - 1) * PAGE_SIZE + 1} - {Math.min(productPage * PAGE_SIZE, filteredProducts.length)} trong số {filteredProducts.length} sản phẩm</p><div className="flex gap-2"><button type="button" disabled={productPage === 1} onClick={() => setProductPage((page) => Math.max(1, page - 1))} className="size-11 rounded-lg border border-[#c9cbe3] disabled:opacity-40">‹</button><button className="size-11 rounded-lg bg-[#3c2bdc] font-bold text-white">{productPage}</button><span className="grid h-11 place-items-center px-2 font-semibold">/ {productTotalPages}</span><button type="button" disabled={productPage === productTotalPages} onClick={() => setProductPage((page) => Math.min(productTotalPages, page + 1))} className="size-11 rounded-lg border border-[#c9cbe3] disabled:opacity-40">›</button></div></div>
      </section>
    </div>
  );

  const renderOrders = () => (
    <div className="space-y-8">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-black">Quản lý đơn hàng</h1><button className="flex h-11 items-center gap-2 rounded-lg bg-[#3c2bdc] px-5 font-bold text-white"><Plus className="size-4" />Add Product</button></div>
      <section className="grid gap-6 xl:grid-cols-4">
        <StatCard label="Doanh thu ngày" value={formatMoney(dashboard.metrics.totalRevenue)} hint="+12.5% so với hôm qua" icon={BadgeDollarSign} tone="bg-indigo-100 text-[#3c2bdc]" />
        <StatCard label="Chờ vận chuyển" value={formatNumber(pendingOrders)} hint="! đơn cần xử lý gấp" icon={Truck} tone="bg-orange-100 text-orange-800" />
        <StatCard label="Khách hàng mới" value={formatNumber(dashboard.metrics.newUsers)} hint="+8% tuần này" icon={UserPlus} tone="bg-emerald-100 text-emerald-700" />
        <StatCard label="Tỷ lệ chuyển đổi" value="3.82%" hint="Ổn định" icon={Sparkles} tone="bg-indigo-50 text-[#3c2bdc]" />
      </section>
      <section className="overflow-hidden rounded-xl border border-[#c9cbe3] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#c9cbe3] p-4">
          <div className="relative min-w-[260px] max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <input value={orderSearch} onChange={(e) => { setOrderSearch(e.target.value); setOrderPage(1); }} placeholder="Tìm kiếm đơn hàng, khách hàng..." className="h-10 w-full rounded-lg border border-[#c9cbe3] pl-10 pr-3 outline-none focus:border-[#3c2bdc]" />
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'All', value: 'all' },
              { label: 'Pending', value: 'pending' },
              { label: 'Completed', value: 'paid' },
              { label: 'Cancelled', value: 'cancelled' }
            ].map((tab) => <button type="button" key={tab.value} onClick={() => changeOrderStatus(tab.value as 'all' | AdminOrder['status'])} className={`rounded-lg px-5 py-2 text-sm font-bold ${orderStatus === tab.value ? 'bg-[#3c2bdc] text-white' : 'text-slate-700'}`}>{tab.label}</button>)}
          </div>
          <div className="flex gap-3"><button className="flex h-10 items-center gap-2 rounded-lg border border-[#c9cbe3] px-4 text-sm font-bold"><CalendarDays className="size-4" />Last 30 Days</button><button type="button" onClick={exportOrdersCsv} className="flex size-10 items-center justify-center rounded-lg border border-[#c9cbe3]"><Download className="size-4" /></button></div>
        </div>
        <AdminOrdersTable orders={paginatedOrders} />
        <div className="flex items-center justify-between border-t border-[#d7d9ee] p-5"><p>Hiển thị {filteredOrders.length === 0 ? 0 : (orderPage - 1) * PAGE_SIZE + 1} - {Math.min(orderPage * PAGE_SIZE, filteredOrders.length)} trên {filteredOrders.length} đơn hàng</p><div className="flex gap-2"><button type="button" disabled={orderPage === 1} onClick={() => setOrderPage((page) => Math.max(1, page - 1))} className="size-10 rounded-lg border disabled:opacity-40">‹</button><button className="size-10 rounded-lg bg-[#3c2bdc] text-white">{orderPage}</button><span className="grid h-10 place-items-center px-2 font-semibold">/ {orderTotalPages}</span><button type="button" disabled={orderPage === orderTotalPages} onClick={() => setOrderPage((page) => Math.min(orderTotalPages, page + 1))} className="size-10 rounded-lg border disabled:opacity-40">›</button></div></div>
      </section>
      <section className="grid gap-6 xl:grid-cols-[1fr_0.48fr]"><div className="rounded-xl border border-[#d7d9ee] bg-white p-6"><h2 className="text-2xl font-black">Hiệu suất giao hàng</h2><div className="mt-10 flex h-52 items-end justify-around gap-4">{[82, 88, 72, 96, 8, 64, 6].map((height, index) => <div key={index} className="flex flex-1 flex-col items-center gap-3"><div className="w-full max-w-16 rounded-t bg-[#5b50d8]" style={{ height: `${height}%` }}><div className="h-4 rounded-t bg-red-500" /></div><span className="text-xs font-bold">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][index]}</span></div>)}</div></div><div className="rounded-xl border border-[#d7d9ee] bg-white p-6"><h2 className="text-2xl font-black">Sản phẩm bán chạy</h2><div className="mt-6 space-y-5">{dashboard.topProducts.map((product) => <div key={product.id} className="flex items-center gap-4"><img src={product.image} alt={product.name} className="size-12 rounded-lg object-cover" /><div className="flex-1"><p className="font-bold">{product.name}</p><p className="text-sm text-slate-500">{product.orderCount} đơn hàng</p></div><span className="text-sm font-bold text-emerald-600">+12%</span></div>)}</div><Link to="/admin" className="mt-6 block font-bold text-[#3425d6]">Xem báo cáo chi tiết</Link></div></section>
    </div>
  );

  const renderBanners = () => (
    <section className="rounded-xl border border-[#c9cbe3] bg-white p-6">
      <h1 className="text-3xl font-black">Banner Admin</h1>
      {bannerError ? <div className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{bannerError}</div> : null}
      <form onSubmit={submitBanner} className="mt-6 grid gap-4 md:grid-cols-2">
        <input type="file" accept="image/*" onChange={(e) => setBannerForm((p) => ({ ...p, imageFile: e.target.files?.[0] ?? null }))} className="rounded-lg border px-3 py-3 md:col-span-2" />
        <input placeholder="Image URL fallback" value={bannerForm.image} onChange={(e) => setBannerForm((p) => ({ ...p, image: e.target.value }))} className="rounded-lg border px-3 py-3 md:col-span-2" />
        <input placeholder="Order" type="number" value={bannerForm.order} onChange={(e) => setBannerForm((p) => ({ ...p, order: e.target.value }))} className="rounded-lg border px-3 py-3" />
        <label className="flex items-center gap-2"><input type="checkbox" checked={bannerForm.active} onChange={(e) => setBannerForm((p) => ({ ...p, active: e.target.checked }))} /> Active</label>
        <div className="flex gap-3 md:col-span-2"><button type="submit" disabled={bannerSaving} className="rounded-lg bg-[#3c2bdc] px-5 py-3 font-bold text-white">{bannerSaving ? 'Saving...' : bannerForm.id ? 'Update Banner' : 'Create Banner'}</button><button type="button" onClick={resetBanner} className="rounded-lg border px-5 py-3 font-bold">Reset</button></div>
      </form>
      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{banners.map((banner) => <div key={banner.id} className="overflow-hidden rounded-xl border"><img src={banner.imageUrl} alt="Banner" className="h-40 w-full object-cover" /><div className="flex gap-2 p-4"><button type="button" onClick={() => editBanner(banner)} className="rounded border px-3 py-1">Edit</button><button type="button" onClick={() => removeBanner(banner.id)} className="rounded border border-red-300 px-3 py-1 text-red-600">Delete</button></div></div>)}</div>
    </section>
  );

    return (
    <main className="space-y-6">
      <div className="flex justify-end">
        <Link
          to="/"
          className="group inline-flex h-11 items-center gap-2 rounded-lg border border-[#c9cbe3] bg-white px-5 text-sm font-black text-[#0f1b2d] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#3c2bdc] hover:bg-[#3c2bdc] hover:text-white hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#3c2bdc]/30"
        >
          <Home className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
          Trang chủ
        </Link>
      </div>
      {section === 'dashboard' ? renderOverview() : section === 'products' ? renderProducts() : section === 'orders' ? renderOrders() : section === 'banners' ? renderBanners() : <section className="rounded-xl border bg-white p-6"><h2 className="text-2xl font-bold">Thông tin user</h2><div className="mt-4 space-y-2"><div>Email: {user?.email}</div><div>Role: {user?.role}</div></div></section>}
    </main>
  );
};

const ProductForm = ({ form, saving, setForm, submit, reset }: { form: FormState; saving: boolean; setForm: React.Dispatch<React.SetStateAction<FormState>>; submit: (e: React.FormEvent) => Promise<void>; reset: () => void }) => (
  <form onSubmit={submit} className="grid gap-4 rounded-xl border border-[#c9cbe3] bg-white p-6 md:grid-cols-2 xl:grid-cols-4">
    <div className="md:col-span-2 xl:col-span-4"><h2 className="text-2xl font-black">{form.id ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm'}</h2><p className="text-slate-500">Form này giữ logic CRUD hiện tại của admin.</p></div>
    <input placeholder="Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <input placeholder="Slug" value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <input placeholder="Price" type="number" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <input placeholder="Category" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <input type="file" accept="image/*" onChange={(e) => setForm((p) => ({ ...p, imageFile: e.target.files?.[0] ?? null }))} className="rounded-lg border px-3 py-3 md:col-span-2" />
    <input placeholder="Image URL fallback" value={form.image} onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))} className="rounded-lg border px-3 py-3 md:col-span-2" />
    <textarea placeholder="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="rounded-lg border px-3 py-3 md:col-span-2 xl:col-span-4" />
    <input placeholder="Compare At Price" type="number" value={form.compareAtPrice} onChange={(e) => setForm((p) => ({ ...p, compareAtPrice: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <input placeholder="Discount %" type="number" value={form.discountPercent} onChange={(e) => setForm((p) => ({ ...p, discountPercent: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <input placeholder="Stock" type="number" value={form.stock} onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <input placeholder="Rating" type="number" step="0.1" value={form.rating} onChange={(e) => setForm((p) => ({ ...p, rating: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))} /> Featured</label>
    <label className="flex items-center gap-2"><input type="checkbox" checked={form.isNew} onChange={(e) => setForm((p) => ({ ...p, isNew: e.target.checked }))} /> New</label>
    <label className="flex items-center gap-2"><input type="checkbox" checked={form.active} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} /> Active</label>
    <div className="flex gap-3"><button type="submit" disabled={saving} className="rounded-lg bg-[#3c2bdc] px-5 py-3 font-bold text-white">{saving ? 'Saving...' : form.id ? 'Update' : 'Create'}</button><button type="button" onClick={reset} className="rounded-lg border px-5 py-3 font-bold">Reset</button></div>
  </form>
);

const AdminOrdersTable = ({ orders, compact = false }: { orders: AdminOrder[]; compact?: boolean }) => (
  <div className="overflow-x-auto">
    <table className="min-w-full text-left">
      <thead className="bg-[#eef2fb] text-xs font-black uppercase tracking-[0.16em] text-slate-700"><tr><th className="px-6 py-5"><input type="checkbox" /></th><th className="px-6 py-5">Order ID</th><th className="px-6 py-5">Customer</th><th className="px-6 py-5">Date</th><th className="px-6 py-5">{compact ? 'Status' : 'Total Amount'}</th><th className="px-6 py-5">{compact ? 'Amount' : 'Status'}</th><th className="px-6 py-5 text-right">Actions</th></tr></thead>
      <tbody>
        {orders.map((order) => <tr key={order.id} className="border-t border-[#d7d9ee]"><td className="px-6 py-5"><input type="checkbox" /></td><td className="px-6 py-5 font-black text-[#3425d6]">#{order.orderCode}</td><td className="px-6 py-5"><div className="flex items-center gap-3"><span className="flex size-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-black text-[#3425d6]">{initialsOf(order.customerName)}</span><span><span className="block font-bold">{order.customerName}</span><span className="text-sm text-slate-500">{order.customerEmail || 'No email'}</span></span></div></td><td className="px-6 py-5 text-sm font-semibold">{formatAdminDate(order.createdAt)}</td>{compact ? <><td className="px-6 py-5"><span className={`rounded-full px-4 py-1 text-xs font-bold ${orderStatusClass[order.status]}`}>{orderStatusLabel[order.status]}</span></td><td className="px-6 py-5 font-bold">{formatMoney(order.total)}</td></> : <><td className="px-6 py-5 font-bold">{formatMoney(order.total)}</td><td className="px-6 py-5"><span className={`rounded-full px-4 py-1 text-xs font-bold uppercase ${orderStatusClass[order.status]}`}>• {orderStatusLabel[order.status]}</span></td></>}<td className="px-6 py-5"><div className="flex justify-end gap-4"><Eye className="size-5" /><Printer className="size-5" /><MoreVertical className="size-5" /></div></td></tr>)}
      </tbody>
    </table>
  </div>
);








