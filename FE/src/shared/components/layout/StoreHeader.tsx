import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Heart, MonitorSmartphone, Search, ShoppingBag, User } from "lucide-react";
import { authApi } from "@/modules/auth/api/auth.api";
import { tokenStore } from "@/modules/auth/store/token.store";
import { favoritesStore } from "@/modules/favorites/store/favorites.store";

const navItems = [
  { label: "Store", to: "/" },
  { label: "Mac", to: "/categories?category=Mac" },
  { label: "iPad", to: "/categories?category=iPad" },
  { label: "iPhone", to: "/categories?category=iPhone" },
  { label: "Watch", to: "/categories?category=Watch" },
  { label: "Support", to: "/profile" },
];

const isActiveItem = (pathname: string, search: string, to: string) => {
  const [targetPath, targetSearch = ""] = to.split("?");
  if (targetPath === "/") return pathname === "/";
  if (targetPath !== pathname) return false;
  if (!targetSearch) return true;

  const targetParams = new URLSearchParams(targetSearch);
  const currentParams = new URLSearchParams(search);
  return Array.from(targetParams.entries()).every(([key, value]) => currentParams.get(key) === value);
};

export const StoreHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState(() => new URLSearchParams(location.search).get("q") ?? "");
  const [favoriteCount, setFavoriteCount] = useState(() => favoritesStore.count());
  const [profileHref, setProfileHref] = useState("/profile");

  useEffect(() => {
    setSearchQuery(new URLSearchParams(location.search).get("q") ?? "");
  }, [location.search]);

  useEffect(() => {
    const syncFavorites = () => setFavoriteCount(favoritesStore.count());
    window.addEventListener("favorites:changed", syncFavorites);
    return () => window.removeEventListener("favorites:changed", syncFavorites);
  }, []);

  useEffect(() => {
    const token = tokenStore.get();
    if (!token) {
      setProfileHref("/profile");
      return;
    }

    void authApi
      .getMe()
      .then((response) => {
        const role = (response.data as { role?: string } | undefined)?.role;
        setProfileHref(role === "admin" ? "/admin" : "/profile");
      })
      .catch(() => setProfileHref("/profile"));
  }, []);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    navigate(query ? "/categories?q=" + encodeURIComponent(query) : "/categories");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#d2d2d7] bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-5">
        <Link to="/" className="flex items-center gap-2 text-lg font-semibold text-[#1d1d1f]">
          <MonitorSmartphone className="size-6" />
          LUXE
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-[#1d1d1f] md:flex">
          {navItems.map((item) => (
            <Link key={item.label} to={item.to} className={isActiveItem(location.pathname, location.search, item.to) ? "font-semibold text-[#0066cc] underline underline-offset-4" : "transition hover:text-[#0066cc]"}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4 text-[#1d1d1f]">
          <form onSubmit={handleSearchSubmit} className="hidden h-8 items-center gap-2 rounded-full bg-[#f5f5f7] px-3 md:flex">
            <Search className="size-4" />
            <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search" className="h-full w-28 bg-transparent text-xs outline-none placeholder:text-[#86868b] lg:w-40" />
          </form>
          <button type="button" onClick={() => navigate(searchQuery.trim() ? "/categories?q=" + encodeURIComponent(searchQuery.trim()) : "/categories")} className="md:hidden" aria-label="Tìm kiếm">
            <Search className="size-5" />
          </button>
          <Link to="/favorites" className="relative" aria-label="Yêu thích">
            <Heart className="size-5" />
            {favoriteCount > 0 ? <span className="absolute -right-2 -top-2 rounded-full bg-[#0066cc] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{favoriteCount}</span> : null}
          </Link>
          <Link to={profileHref} aria-label="Tài khoản"><User className="size-5" /></Link>
          <Link to="/cart" aria-label="Giỏ hàng"><ShoppingBag className="size-5" /></Link>
        </div>
      </div>
    </header>
  );
};

