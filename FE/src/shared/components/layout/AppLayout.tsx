import { useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Box, Grid3X3, HelpCircle, LogOut, Menu, Package, Search, Settings, ShoppingCart, Store, Upload, User, Zap } from 'lucide-react';
import { authApi } from '@/modules/auth/api/auth.api';
import { tokenStore } from '@/modules/auth/store/token.store';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/lib/utils';
import type { CurrentUser } from '@/modules/auth/types/auth.types';

type NavItem = {
  to: string;
  label: string;
  icon: typeof Grid3X3;
};

const adminNavItems: NavItem[] = [
  { to: '/admin', label: 'Tổng quan', icon: Grid3X3 },
  { to: '/admin?section=products', label: 'Sản phẩm', icon: Box },
  { to: '/admin?section=flashsale', label: 'Flashsale', icon: Zap },
  { to: '/admin?section=categories', label: 'Danh mục', icon: Package },
  { to: '/admin?section=orders', label: 'Đơn hàng', icon: ShoppingCart },
  { to: '/admin?section=banners', label: 'Banner', icon: Package },
  { to: '/admin?section=users', label: 'Cài đặt', icon: Settings }
];

const userNavItems: NavItem[] = [
  { to: '/orders', label: 'Thông tin đơn hàng', icon: ShoppingCart },
  { to: '/profile', label: 'Thông tin user', icon: User }
];

export const AppLayout = () => {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    authApi
      .getMe()
      .then((res) => setUser(res.data as CurrentUser))
      .catch(() => {
        tokenStore.clear();
        navigate('/login');
      });
  }, [navigate]);

  const handleLogout = () => {
    tokenStore.clear();
    navigate('/login');
  };

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'AD';
  const activeSection = useMemo(() => new URLSearchParams(location.search).get('section') ?? '', [location.search]);
  const isAdminArea = location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  const isAdmin = user?.role === 'admin';
  const navItems = isAdminArea ? adminNavItems : userNavItems;

  return (
    <div className="min-h-screen bg-[#f6f7ff] text-[#0f1b2d]">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[280px] -translate-x-full flex-col border-r border-[#c9cbe3] bg-white transition-transform lg:translate-x-0',
          sidebarOpen && 'translate-x-0'
        )}
      >
        <div className="flex h-24 items-center gap-4 px-6">
          <Link to={isAdminArea ? '/admin' : '/'} className="flex items-center gap-4">
            <span className="flex size-12 items-center justify-center rounded-xl bg-[#3c2bdc] text-white shadow-lg shadow-indigo-200">
              <Store className="size-6" />
            </span>
            <span>
              <span className="block text-2xl font-black leading-none text-[#3827d8]">Store Admin</span>
              <span className="text-sm font-semibold tracking-wide text-slate-700">Premium Tier</span>
            </span>
          </Link>
        </div>

        <nav className="mt-6 flex-1 space-y-2 px-4">
          {navItems.map((item) => {
            const itemSection = item.to.includes('?') ? new URLSearchParams(item.to.split('?')[1]).get('section') ?? '' : '';
            const isActive = isAdminArea
              ? item.to === '/admin'
                ? location.pathname === '/admin' && !activeSection
                : activeSection === itemSection
              : location.pathname === item.to;

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'relative flex h-12 items-center gap-4 px-4 text-[15px] font-semibold transition-colors',
                  isActive ? 'bg-[#eceaff] text-[#3425d6]' : 'text-[#202238] hover:bg-[#f2f1ff] hover:text-[#3425d6]'
                )}
              >
                {isActive ? <span className="absolute left-0 top-0 h-full w-1 bg-[#3425d6]" /> : null}
                <item.icon className="size-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#c9cbe3] p-6">
          {isAdminArea && !isAdmin ? <p className="mb-4 text-sm font-semibold text-red-600">Bạn không có quyền truy cập khu vực admin.</p> : null}
          <Button className="mb-8 h-12 w-full gap-2 rounded-xl bg-[#3c2bdc] font-bold text-white shadow-xl shadow-indigo-100 hover:bg-[#2f20c4]">
            <Upload className="size-4" />
            Nâng cấp gói
          </Button>
          <button type="button" className="mb-6 flex items-center gap-4 text-sm font-semibold text-slate-700">
            <HelpCircle className="size-5" />
            Hỗ trợ
          </button>
          <button type="button" onClick={handleLogout} className="flex items-center gap-4 text-sm font-semibold text-red-600">
            <LogOut className="size-5" />
            Đăng xuất
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[280px]">
        <header className="sticky top-0 z-40 flex h-20 items-center justify-between border-b border-[#c9cbe3] bg-[#f6f7ff]/95 px-4 backdrop-blur md:px-8">
          <div className="flex flex-1 items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => setSidebarOpen((open) => !open)} className="lg:hidden">
              <Menu className="size-4" />
            </Button>
            <div className="relative hidden w-full max-w-[840px] md:block">
              <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-500" />
              <input
                className="h-12 w-full rounded-lg border border-[#bfc2df] bg-[#f0f2fb] pl-12 pr-4 text-sm outline-none transition focus:border-[#3c2bdc] focus:ring-4 focus:ring-indigo-100"
                placeholder={isAdminArea ? 'Tìm kiếm đơn hàng, khách hàng, số liệu...' : 'Tìm kiếm...'}
              />
            </div>
          </div>

          <div className="flex items-center gap-5">
            <button type="button" className="relative text-slate-800">
              <Bell className="size-6" />
              <span className="absolute -right-1 -top-1 size-2 rounded-full bg-red-600" />
            </button>
            <div className="hidden h-10 w-px bg-[#c9cbe3] md:block" />
            <div className="hidden text-right md:block">
              <p className="font-bold text-slate-950">{isAdminArea ? 'Quản trị viên' : user?.email}</p>
              <p className="text-xs uppercase tracking-widest text-slate-500">{isAdminArea ? 'Quản lý' : user?.role}</p>
            </div>
            <Avatar className="size-11 border-2 border-[#3c2bdc]">
              <AvatarImage src={user?.avatarUrl} alt={user?.email} />
              <AvatarFallback className="bg-[#eceaff] font-bold text-[#3425d6]">{initials}</AvatarFallback>
            </Avatar>
          </div>
        </header>

        <main className="px-4 py-6 md:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
};



