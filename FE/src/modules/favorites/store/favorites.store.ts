export type FavoriteProduct = {
  id: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  category?: string;
  brand?: string;
};

const FAVORITES_KEY = 'luxe:favorites';

const readFavorites = (): FavoriteProduct[] => {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    return raw ? (JSON.parse(raw) as FavoriteProduct[]) : [];
  } catch {
    return [];
  }
};

const writeFavorites = (items: FavoriteProduct[]) => {
  window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('favorites:changed'));
};

export const favoritesStore = {
  getAll: readFavorites,
  count: () => readFavorites().length,
  has: (productId: string) => readFavorites().some((item) => item.id === productId),
  toggle: (product: FavoriteProduct) => {
    const current = readFavorites();
    const exists = current.some((item) => item.id === product.id);
    const next = exists ? current.filter((item) => item.id !== product.id) : [product, ...current];
    writeFavorites(next);
    return !exists;
  },
  remove: (productId: string) => {
    writeFavorites(readFavorites().filter((item) => item.id !== productId));
  }
};
