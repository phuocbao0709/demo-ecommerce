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
  isFlashSale?: boolean;
  flashSalePrice?: number;
  flashSaleStartsAt?: string;
  flashSaleEndsAt?: string;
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
  isFlashSale: boolean;
  flashSalePrice: string;
  flashSaleStartsAt: string;
  flashSaleEndsAt: string;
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

type OrderChartPoint = {
  date: string;
  label: string;
  orderCount: number;
  revenue: number;
};

type DashboardData = {
  metrics: AdminMetrics;
  orderChart?: OrderChartPoint[];
  recentOrders: AdminOrder[];
  topProducts: TopProduct[];
  flashSaleCount?: number;
  categories?: string[];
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

const emptyDashboard: DashboardData = { metrics: emptyMetrics, orderChart: [], recentOrders: [], topProducts: [] };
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
  isFlashSale: false,
  flashSalePrice: '',
  flashSaleStartsAt: '',
  flashSaleEndsAt: '',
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

const buildOrderChartFromOrders = (orders: AdminOrder[]): OrderChartPoint[] => {
  if (orders.length === 0) return [];

  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - 29);
  start.setHours(0, 0, 0, 0);

  const chartByDate = new Map<string, OrderChartPoint>();
  Array.from({ length: 30 }).forEach((_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = date.toISOString().slice(0, 10);
    chartByDate.set(key, {
      date: key,
      label: new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(date),
      orderCount: 0,
      revenue: 0
    });
  });

  orders.forEach((order) => {
    const date = new Date(order.createdAt);
    const key = date.toISOString().slice(0, 10);
    const point = chartByDate.get(key);
    if (!point) return;

    point.orderCount += 1;
    if (order.status === 'paid') point.revenue += Number(order.total || 0);
  });

  return Array.from(chartByDate.values());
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
const OrdersLineChart = ({ points }: { points: OrderChartPoint[] }) => {
  const hasOrders = points.some((point) => point.orderCount > 0 || point.revenue > 0);
  const data = hasOrders ? points : [];
  const totalOrders = data.reduce((sum, point) => sum + point.orderCount, 0);
  const totalRevenue = data.reduce((sum, point) => sum + point.revenue, 0);
  const peak = data.reduce<OrderChartPoint | null>((best, point) => (!best || point.orderCount > best.orderCount ? point : best), null);
  const maxOrders = Math.max(1, ...data.map((point) => point.orderCount));
  const width = 1000;
  const height = 360;
  const paddingX = 58;
  const paddingTop = 34;
  const paddingBottom = 64;
  const chartHeight = height - paddingTop - paddingBottom;
  const xFor = (index: number) => paddingX + (index * (width - paddingX * 2)) / Math.max(1, data.length - 1);
  const yFor = (value: number) => paddingTop + chartHeight - (value / maxOrders) * chartHeight;
  const linePath = data.map((point, index) => `${index === 0 ? 'M' : 'L'}${xFor(index).toFixed(2)} ${yFor(point.orderCount).toFixed(2)}`).join(' ');
  const areaPath = linePath ? `${linePath} L${xFor(data.length - 1).toFixed(2)} ${height - paddingBottom} L${xFor(0).toFixed(2)} ${height - paddingBottom} Z` : '';
  const labelStep = Math.max(1, Math.ceil(data.length / 6));
  const gridLines = Array.from({ length: 5 }).map((_, index) => {
    const value = Math.round((maxOrders * (4 - index)) / 4);
    return { value, y: paddingTop + (chartHeight * index) / 4 };
  });

  return (
    <div className="overflow-hidden rounded-2xl border border-[#d7d9ee] bg-white shadow-sm">
      <div className="grid gap-3 border-b border-[#e5e7f3] bg-[#f8f9ff] p-5 sm:grid-cols-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">Tổng đơn</p>
          <p className="mt-2 text-2xl font-black text-[#0f1b2d]">{formatNumber(totalOrders)}</p>
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">Doanh thu</p>
          <p className="mt-2 text-2xl font-black text-[#0f1b2d]">{formatMoney(totalRevenue)}</p>
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">Cao nhất</p>
          <p className="mt-2 text-2xl font-black text-[#0f1b2d]">{peak ? `${peak.orderCount} đơn` : '0 đơn'}</p>
        </div>
      </div>

      <div className="relative h-[390px] bg-gradient-to-b from-white via-white to-[#f3f5ff] p-4">
        {data.length === 0 ? (
          <div className="grid h-full place-items-center rounded-xl border border-dashed border-[#c9cbe3] bg-white/70 text-sm font-semibold text-slate-500">Chưa có đơn hàng trong 30 ngày gần nhất.</div>
        ) : (
          <svg className="h-full w-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="Biểu đồ đơn hàng 30 ngày">
            <defs>
              <linearGradient id="ordersFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#4a3df0" stopOpacity="0.25" />
                <stop offset="0.72" stopColor="#4a3df0" stopOpacity="0.05" />
                <stop offset="1" stopColor="#4a3df0" stopOpacity="0" />
              </linearGradient>
              <filter id="ordersShadow" x="-10%" y="-20%" width="120%" height="140%">
                <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#3126c8" floodOpacity="0.18" />
              </filter>
            </defs>

            {gridLines.map((line) => (
              <g key={line.y}>
                <line x1={paddingX} x2={width - paddingX} y1={line.y} y2={line.y} stroke="#d9ddef" strokeDasharray="8 10" />
                <text x="18" y={line.y + 6} className="fill-slate-500 text-[22px] font-bold">{line.value}</text>
              </g>
            ))}

            <path d={areaPath} fill="url(#ordersFill)" />
            <path d={linePath} fill="none" stroke="#4a3df0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" filter="url(#ordersShadow)" />
            <path d={linePath} fill="none" stroke="#7c72ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

            {data.map((point, index) => {
              const x = xFor(index);
              const y = yFor(point.orderCount);
              const showLabel = index % labelStep === 0 || index === data.length - 1;
              return (
                <g key={point.date}>
                  {point.orderCount > 0 ? <line x1={x} x2={x} y1={y} y2={height - paddingBottom} stroke="#4a3df0" strokeOpacity="0.16" strokeDasharray="5 8" /> : null}
                  <circle cx={x} cy={y} r={point.orderCount > 0 ? 7 : 4} fill={point.orderCount > 0 ? '#4a3df0' : '#cfd4e8'} stroke="white" strokeWidth="4">
                    <title>{`${point.label}: ${point.orderCount} đơn - ${formatMoney(point.revenue)}`}</title>
                  </circle>
                  {showLabel ? <text x={x} y={height - 24} textAnchor="middle" className="fill-slate-600 text-[22px] font-bold">{point.label}</text> : null}
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
};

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
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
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
  const categoryStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      const key = item.category || 'Chua phan loai';
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [items]);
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
  const flashSaleItems = items.filter((item) => item.isFlashSale);
  const nonFlashSaleItems = items.filter((item) => item.active && !item.isFlashSale);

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
      isFlashSale: Boolean(product.isFlashSale),
      flashSalePrice: String(product.flashSalePrice ?? ''),
      flashSaleStartsAt: product.flashSaleStartsAt ? String(product.flashSaleStartsAt).slice(0, 16) : '',
      flashSaleEndsAt: product.flashSaleEndsAt ? String(product.flashSaleEndsAt).slice(0, 16) : '',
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
      payload.append('isFlashSale', String(form.isFlashSale));
      if (form.flashSalePrice) payload.append('flashSalePrice', String(Number(form.flashSalePrice)));
      if (form.flashSaleStartsAt) payload.append('flashSaleStartsAt', new Date(form.flashSaleStartsAt).toISOString());
      if (form.flashSaleEndsAt) payload.append('flashSaleEndsAt', new Date(form.flashSaleEndsAt).toISOString());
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

  const addProductToFlashSale = async (product: Product) => {
    const payload = new FormData();
    payload.append('isFlashSale', 'true');
    payload.append('flashSalePrice', String(product.flashSalePrice ?? product.price));
    await productApi.update(product.id, payload);
    await load();
  };

  const removeProductFromFlashSale = async (product: Product) => {
    const payload = new FormData();
    payload.append('isFlashSale', 'false');
    await productApi.update(product.id, payload);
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

  const updateOrderEverywhere = (updatedOrder: AdminOrder) => {
    setOrders((current) => current.map((order) => (order.id === updatedOrder.id ? updatedOrder : order)));
    setDashboard((current) => {
      const previousOrder = current.recentOrders.find((order) => order.id === updatedOrder.id) ?? orders.find((order) => order.id === updatedOrder.id);
      const wasPaid = previousOrder?.status === 'paid';
      const wasPending = previousOrder?.status === 'pending';
      const becameCancelled = previousOrder?.status !== 'cancelled' && updatedOrder.status === 'cancelled';

      return {
        ...current,
        recentOrders: current.recentOrders.map((order) => (order.id === updatedOrder.id ? updatedOrder : order)),
        metrics: {
          ...current.metrics,
          paidOrderCount: becameCancelled && wasPaid ? Math.max(0, current.metrics.paidOrderCount - 1) : current.metrics.paidOrderCount,
          pendingOrderCount: becameCancelled && wasPending ? Math.max(0, current.metrics.pendingOrderCount - 1) : current.metrics.pendingOrderCount,
          cancelledOrderCount: becameCancelled ? current.metrics.cancelledOrderCount + 1 : current.metrics.cancelledOrderCount
        }
      };
    });
  };

  const cancelOrderAsAdmin = async (order: AdminOrder) => {
    if (order.status === 'cancelled' || cancellingOrderId) return;
    const confirmed = window.confirm(`Hủy đơn hàng #${order.orderCode}?`);
    if (!confirmed) return;

    setCancellingOrderId(order.id);
    try {
      const response = await adminApi.cancelOrder(order.id);
      updateOrderEverywhere(response.data as AdminOrder);
    } finally {
      setCancellingOrderId(null);
    }
  };
  const exportOrdersCsv = () => {
    const rows = [['Order Code', 'Customer', 'Email', 'Trạng thái', 'Total', 'Created At'], ...filteredOrders.map((order) => [order.orderCode, order.customerName, order.customerEmail, order.status, String(order.total), order.createdAt])];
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
          <p className="mt-2 text-slate-600">Thống kê đơn hàng, doanh thu và sản phẩm trong 30 ngày gần nhất.</p>
        </div>
        <div className="flex gap-3">
          <select value={overviewRange} onChange={(e) => setOverviewRange(e.target.value)} className="h-11 rounded-lg border border-[#c9cbe3] bg-white px-4 text-sm font-bold"><option value="30">30 ngày gần nhất</option></select>
          <button type="button" onClick={exportOrdersCsv} className="flex h-11 items-center gap-2 rounded-lg border border-[#c9cbe3] bg-white px-4 text-sm font-bold"><Download className="size-4" />Export Report</button>
        </div>
      </div>

      <section className="grid gap-6 lg:grid-cols-3">
        <StatCard label="Doanh thu 30 ngày" value={formatMoney(dashboard.metrics.totalRevenue)} hint="Từ các đơn đã thanh toán" icon={BadgeDollarSign} tone="bg-indigo-100 text-[#3c2bdc]" />
        <StatCard label="Đơn hàng 30 ngày" value={formatNumber(dashboard.metrics.paidOrderCount + dashboard.metrics.pendingOrderCount + dashboard.metrics.cancelledOrderCount)} hint="Tất cả trạng thái đơn hàng" icon={ShoppingBag} tone="bg-orange-50 text-orange-700" />
        <StatCard label="New Customers" value={formatNumber(dashboard.metrics.newUsers)} hint="-2.4%" icon={Users} tone="bg-emerald-100 text-emerald-700" />
        <StatCard label="Danh mục" value={formatNumber((dashboard.categories ?? []).length || categoryStats.length)} hint="Nhóm sản phẩm hiện có" icon={PackageCheck} tone="bg-indigo-100 text-[#3c2bdc]" />
      </section>

      <section className="rounded-xl border border-[#d7d9ee] bg-white p-6 shadow-sm">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-black">Thống kê đơn hàng</h2>
            <p className="text-slate-600">Số đơn phát sinh theo ngày trong 30 ngày gần nhất</p>
          </div>
          <div className="flex gap-5 text-sm font-semibold"><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-[#3c2bdc]" />Đơn hàng</span></div>
        </div>
        <OrdersLineChart points={(dashboard.orderChart?.length ? dashboard.orderChart : buildOrderChartFromOrders(dashboard.recentOrders))} />
      </section>

      <section className="overflow-hidden rounded-xl border border-[#d7d9ee] bg-white shadow-sm">
        <div className="flex items-center justify-between p-6"><h2 className="text-2xl font-black">Recent Orders</h2><Link to="/admin?section=orders" className="text-sm font-bold text-[#3425d6]">View All Orders</Link></div>
        <AdminOrdersTable orders={dashboard.recentOrders} compact cancellingOrderId={cancellingOrderId} onCancelOrder={cancelOrderAsAdmin} />
      </section>
    </div>
  );

  const renderProducts = () => (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <p className="font-semibold text-slate-700">Trang chủ <span className="mx-2"></span> <span className="text-[#3425d6]">Quản lý sản phẩm</span></p>
          <h1 className="mt-3 text-4xl font-black">Quản lý sản phẩm</h1>
        </div>
        <div className="flex gap-3"><button className="flex h-14 items-center gap-3 rounded-xl border border-[#c9cbe3] bg-white px-7 font-bold"><Filter className="size-5" />Bộ lọc nâng cao</button><button type="button" onClick={() => { reset(); setShowProductForm(true); }} className="flex h-14 items-center gap-3 rounded-xl bg-[#3c2bdc] px-7 font-bold text-white"><Plus className="size-5" />Thêm sản phẩm</button></div>
      </div>

      <section className="grid gap-5 xl:grid-cols-4">
        <StatCard label="Tổng sản phẩm" value={formatNumber(items.length)} hint="Tất cả sản phẩm" icon={PackageCheck} tone="bg-indigo-100 text-[#3c2bdc]" />
        <StatCard label="Đang kinh doanh" value={formatNumber(activeProducts)} hint="Đang active" icon={CheckCircle2} tone="bg-emerald-100 text-emerald-700" />
        <StatCard label="Sắp hết hàng" value={formatNumber(lowStockProducts)} hint="Tồn kho <= 15" icon={AlertTriangle} tone="bg-orange-100 text-orange-700" />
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
                return <tr key={item.id} className="border-t border-[#d7d9ee]"><td className="px-8 py-5"><input type="checkbox" /></td><td className="px-4 py-5"><div className="flex items-center gap-4"><img src={item.image} alt={item.name} className="size-16 rounded-lg border object-cover" /><div><p className="max-w-[260px] font-black">{item.name}</p><p className="text-sm text-slate-500">{item.category}  {item.slug}</p></div></div></td><td className="px-4 py-5 font-semibold uppercase">{item.slug.slice(0, 10)}</td><td className="px-4 py-5 font-semibold">{formatMoney(item.price)}</td><td className="px-4 py-5"><span className={`inline-flex rounded-full border px-4 py-1 text-sm font-semibold ${status.className}`}> {status.label}</span></td><td className="px-4 py-5 font-semibold">{item.stock} on v9</td><td className="px-4 py-5"><div className="flex justify-end gap-4"><button onClick={() => editProduct(item)}><Pencil className="size-5" /></button><button onClick={() => remove(item.id)}><Trash2 className="size-5" /></button><MoreVertical className="size-5" /></div></td></tr>;
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-[#d7d9ee] p-6"><p className="font-semibold">Hiển thị {filteredProducts.length === 0 ? 0 : (productPage - 1) * PAGE_SIZE + 1} - {Math.min(productPage * PAGE_SIZE, filteredProducts.length)} trong số {filteredProducts.length} sản phẩm</p><div className="flex gap-2"><button type="button" disabled={productPage === 1} onClick={() => setProductPage((page) => Math.max(1, page - 1))} className="size-11 rounded-lg border border-[#c9cbe3] disabled:opacity-40"></button><button className="size-11 rounded-lg bg-[#3c2bdc] font-bold text-white">{productPage}</button><span className="grid h-11 place-items-center px-2 font-semibold">/ {productTotalPages}</span><button type="button" disabled={productPage === productTotalPages} onClick={() => setProductPage((page) => Math.min(productTotalPages, page + 1))} className="size-11 rounded-lg border border-[#c9cbe3] disabled:opacity-40"></button></div></div>
      </section>
    </div>
  );

  const renderOrders = () => (
    <div className="space-y-8">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-black">Quản lý đơn hàng</h1><button className="flex h-11 items-center gap-2 rounded-lg bg-[#3c2bdc] px-5 font-bold text-white"><Plus className="size-4" />Add Product</button></div>
      <section className="grid gap-6 xl:grid-cols-4">
        <StatCard label="Doanh thu ngày" value={formatMoney(dashboard.metrics.totalRevenue)} hint="+12.5% so với hôm qua" icon={BadgeDollarSign} tone="bg-indigo-100 text-[#3c2bdc]" />
        <StatCard label="Chờ vận chuyển" value={formatNumber(pendingOrders)} hint="Đơn cần xử lý gấp" icon={Truck} tone="bg-orange-100 text-orange-800" />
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
        <AdminOrdersTable orders={paginatedOrders} cancellingOrderId={cancellingOrderId} onCancelOrder={cancelOrderAsAdmin} />
        <div className="flex items-center justify-between border-t border-[#d7d9ee] p-5"><p>Hiển thị {filteredOrders.length === 0 ? 0 : (orderPage - 1) * PAGE_SIZE + 1} - {Math.min(orderPage * PAGE_SIZE, filteredOrders.length)} trên {filteredOrders.length} đơn hàng</p><div className="flex gap-2"><button type="button" disabled={orderPage === 1} onClick={() => setOrderPage((page) => Math.max(1, page - 1))} className="size-10 rounded-lg border disabled:opacity-40"></button><button className="size-10 rounded-lg bg-[#3c2bdc] text-white">{orderPage}</button><span className="grid h-10 place-items-center px-2 font-semibold">/ {orderTotalPages}</span><button type="button" disabled={orderPage === orderTotalPages} onClick={() => setOrderPage((page) => Math.min(orderTotalPages, page + 1))} className="size-10 rounded-lg border disabled:opacity-40"></button></div></div>
      </section>
      <section className="grid gap-6 xl:grid-cols-[1fr_0.48fr]"><div className="rounded-xl border border-[#d7d9ee] bg-white p-6"><h2 className="text-2xl font-black">Hiệu suất giao hàng</h2><div className="mt-10 flex h-52 items-end justify-around gap-4">{[82, 88, 72, 96, 8, 64, 6].map((height, index) => <div key={index} className="flex flex-1 flex-col items-center gap-3"><div className="w-full max-w-16 rounded-t bg-[#5b50d8]" style={{ height: `${height}%` }}><div className="h-4 rounded-t bg-red-500" /></div><span className="text-xs font-bold">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][index]}</span></div>)}</div></div><div className="rounded-xl border border-[#d7d9ee] bg-white p-6"><h2 className="text-2xl font-black">Sản phẩm bán chạy</h2><div className="mt-6 space-y-5">{dashboard.topProducts.map((product) => <div key={product.id} className="flex items-center gap-4"><img src={product.image} alt={product.name} className="size-12 rounded-lg object-cover" /><div className="flex-1"><p className="font-bold">{product.name}</p><p className="text-sm text-slate-500">{product.orderCount} đơn hàng</p></div><span className="text-sm font-bold text-emerald-600">+12%</span></div>)}</div><Link to="/admin" className="mt-6 block font-bold text-[#3425d6]">Xem báo cáo chi tiết</Link></div></section>
    </div>
  );

  const renderCategories = () => (

    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.2em] text-slate-500">Trang chủ <span className="mx-2"></span> Danh mục</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-[#0f1b2d]">Quản lý danh mục</h1>
          <p className="mt-2 text-slate-600">Danh mục được tổng hợp từ dữ liệu sản phẩm hiện có.</p>
        </div>
      </div>
      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {categoryStats.map((category) => (
          <article key={category.name} className="rounded-xl border border-[#d7d9ee] bg-white p-5 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">Danh mục</p>
            <h3 className="mt-3 text-xl font-black text-[#0f1b2d]">{category.name}</h3>
            <p className="mt-3 text-3xl font-black text-[#3c2bdc]">{formatNumber(category.count)}</p>
            <button type="button" onClick={() => setProductCategory(category.name)} className="mt-4 rounded-lg border border-[#c9cbe3] px-4 py-2 text-sm font-bold">Loc sản phẩm</button>
          </article>
        ))}
      </section>
    </div>
  );
  const renderFlashSale = () => (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.2em] text-slate-500">Admin</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-[#0f1b2d]">Flashsale sản phẩm</h1>
          <p className="mt-2 text-slate-600">Bật Flashsale cho sản phẩm. Sản phẩm được thêm sẽ hiện trong section Flashsale ở Homepage.</p>
        </div>
        <button type="button" onClick={() => { setForm({ ...emptyForm(), isFlashSale: true }); setShowProductForm(true); }} className="flex h-12 items-center gap-2 rounded-lg bg-[#3c2bdc] px-5 font-bold text-white"><Plus className="size-4" />Tao sản phẩm Flashsale</button>
      </div>
      {showProductForm ? <ProductForm form={form} saving={saving} setForm={setForm} submit={submit} reset={reset} /> : null}

      <section className="overflow-hidden rounded-xl border border-[#c9cbe3] bg-white">
        <div className="flex items-center justify-between border-b border-[#c9cbe3] p-5"><h2 className="text-2xl font-black">Danh sách Flashsale</h2><p className="font-semibold text-slate-600">{flashSaleItems.length} sản phẩm</p></div>
        <div className="overflow-x-auto"><table className="min-w-full text-left"><thead className="bg-[#eef2fb] text-xs font-black uppercase tracking-[0.18em] text-slate-700"><tr><th className="px-5 py-4">Sản phẩm</th><th className="px-5 py-4">Giá gốc</th><th className="px-5 py-4">Giá Flashsale</th><th className="px-5 py-4">Thời gian</th><th className="px-5 py-4 text-right">Thao tác</th></tr></thead><tbody>
          {flashSaleItems.map((item) => <tr key={item.id} className="border-t border-[#d7d9ee]"><td className="px-5 py-4"><div className="flex items-center gap-3"><img src={item.image} alt={item.name} className="size-14 rounded-lg object-cover" /><div><p className="font-black">{item.name}</p><p className="text-sm text-slate-500">{item.category}</p></div></div></td><td className="px-5 py-4 font-semibold">{formatMoney(item.price)}</td><td className="px-5 py-4 font-black text-red-600">{formatMoney(item.flashSalePrice ?? item.price)}</td><td className="px-5 py-4 text-sm font-semibold text-slate-600">{item.flashSaleStartsAt ? formatAdminDate(item.flashSaleStartsAt) : 'Bắt đầu ngay'} - {item.flashSaleEndsAt ? formatAdminDate(item.flashSaleEndsAt) : 'Không giới hạn'}</td><td className="px-5 py-4"><div className="flex justify-end gap-3"><button type="button" onClick={() => editProduct(item)} className="rounded-lg border px-3 py-2 font-bold"><Pencil className="size-4" /></button><button type="button" onClick={() => removeProductFromFlashSale(item)} className="rounded-lg border border-red-200 px-3 py-2 text-red-600">Bỏ</button></div></td></tr>)}
        </tbody></table></div>
        {flashSaleItems.length === 0 ? <div className="p-8 text-center font-semibold text-slate-500">Chưa có sản phẩm Flashsale.</div> : null}
      </section>

      <section className="overflow-hidden rounded-xl border border-[#c9cbe3] bg-white">
        <div className="flex items-center justify-between border-b border-[#c9cbe3] p-5"><h2 className="text-2xl font-black">Thêm sản phẩm có sẵn</h2><p className="font-semibold text-slate-600">{nonFlashSaleItems.length} sản phẩm</p></div>
        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
          {nonFlashSaleItems.map((item) => <article key={item.id} className="flex items-center gap-4 rounded-lg border border-[#d7d9ee] p-4"><img src={item.image} alt={item.name} className="size-16 rounded-lg object-cover" /><div className="min-w-0 flex-1"><p className="truncate font-black">{item.name}</p><p className="text-sm font-semibold text-slate-500">{formatMoney(item.price)}</p></div><button type="button" onClick={() => addProductToFlashSale(item)} className="rounded-lg bg-[#3c2bdc] px-4 py-2 text-sm font-bold text-white">Thêm</button></article>)}
        </div>
        {nonFlashSaleItems.length === 0 ? <div className="p-8 text-center font-semibold text-slate-500">Tất cả sản phẩm dang ban da nam trong Flashsale.</div> : null}
      </section>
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
        <label className="flex items-center gap-2"><input type="checkbox" checked={bannerForm.active} onChange={(e) => setBannerForm((p) => ({ ...p, active: e.target.checked }))} /> Đang bán</label>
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
      {section === 'dashboard' ? renderOverview() : section === 'products' ? renderProducts() : section === 'orders' ? renderOrders() : section === 'banners' ? renderBanners() : section === 'flashsale' ? renderFlashSale() : section === 'categories' ? renderCategories() : <section className="rounded-xl border bg-white p-6"><h2 className="text-2xl font-bold">Thông tin user</h2><div className="mt-4 space-y-2"><div>Email: {user?.email}</div><div>Role: {user?.role}</div></div></section>}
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
    <input placeholder="Tồn kho" type="number" value={form.stock} onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))} /> Featured</label>
    <label className="flex items-center gap-2"><input type="checkbox" checked={form.isNew} onChange={(e) => setForm((p) => ({ ...p, isNew: e.target.checked }))} /> New</label>
    <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFlashSale} onChange={(e) => setForm((p) => ({ ...p, isFlashSale: e.target.checked }))} /> Flashsale</label>
    <input placeholder="Flashsale Price" type="number" value={form.flashSalePrice} onChange={(e) => setForm((p) => ({ ...p, flashSalePrice: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <input type="datetime-local" value={form.flashSaleStartsAt} onChange={(e) => setForm((p) => ({ ...p, flashSaleStartsAt: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <input type="datetime-local" value={form.flashSaleEndsAt} onChange={(e) => setForm((p) => ({ ...p, flashSaleEndsAt: e.target.value }))} className="rounded-lg border px-3 py-3" />
    <label className="flex items-center gap-2"><input type="checkbox" checked={form.active} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} /> Đang bán</label>
    <div className="flex gap-3"><button type="submit" disabled={saving} className="rounded-lg bg-[#3c2bdc] px-5 py-3 font-bold text-white">{saving ? 'Saving...' : form.id ? 'Update' : 'Create'}</button><button type="button" onClick={reset} className="rounded-lg border px-5 py-3 font-bold">Reset</button></div>
  </form>
);

const AdminOrdersTable = ({ orders, compact = false, cancellingOrderId, onCancelOrder }: { orders: AdminOrder[]; compact?: boolean; cancellingOrderId?: string | null; onCancelOrder?: (order: AdminOrder) => void }) => (
  <div className="overflow-x-auto">
    <table className="min-w-full text-left">
      <thead className="bg-[#eef2fb] text-xs font-black uppercase tracking-[0.16em] text-slate-700"><tr><th className="px-6 py-5"><input type="checkbox" /></th><th className="px-6 py-5">Order ID</th><th className="px-6 py-5">Customer</th><th className="px-6 py-5">Date</th><th className="px-6 py-5">{compact ? 'Trạng thái' : 'Total Amount'}</th><th className="px-6 py-5">{compact ? 'Amount' : 'Trạng thái'}</th><th className="px-6 py-5 text-right">Actions</th></tr></thead>
      <tbody>
        {orders.map((order) => <tr key={order.id} className="border-t border-[#d7d9ee]"><td className="px-6 py-5"><input type="checkbox" /></td><td className="px-6 py-5 font-black text-[#3425d6]">#{order.orderCode}</td><td className="px-6 py-5"><div className="flex items-center gap-3"><span className="flex size-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-black text-[#3425d6]">{initialsOf(order.customerName)}</span><span><span className="block font-bold">{order.customerName}</span><span className="text-sm text-slate-500">{order.customerEmail || 'No email'}</span></span></div></td><td className="px-6 py-5 text-sm font-semibold">{formatAdminDate(order.createdAt)}</td>{compact ? <><td className="px-6 py-5"><span className={`rounded-full px-4 py-1 text-xs font-bold ${orderStatusClass[order.status]}`}>{orderStatusLabel[order.status]}</span></td><td className="px-6 py-5 font-bold">{formatMoney(order.total)}</td></> : <><td className="px-6 py-5 font-bold">{formatMoney(order.total)}</td><td className="px-6 py-5"><span className={`rounded-full px-4 py-1 text-xs font-bold uppercase ${orderStatusClass[order.status]}`}> {orderStatusLabel[order.status]}</span></td></>}<td className="px-6 py-5"><div className="flex justify-end gap-3"><Eye className="size-5" /><Printer className="size-5" />{order.status !== 'cancelled' && onCancelOrder ? <button type="button" onClick={() => onCancelOrder(order)} disabled={cancellingOrderId === order.id} className="rounded-lg border border-red-200 px-3 py-1 text-xs font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60">{cancellingOrderId === order.id ? 'Đang hủy' : 'Hủy'}</button> : null}<MoreVertical className="size-5" /></div></td></tr>)}
      </tbody>
    </table>
  </div>
);































