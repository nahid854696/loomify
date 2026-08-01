import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartItem, Product, User } from "@/data/demoData";
import {
  authService,
  cartService,
  wishlistService,
} from "@/services/api";

type Theme = "light" | "dark";

type AppContextValue = {
  user: User | null;
  loading: boolean;
  theme: Theme;
  cart: CartItem[];
  cartCount: number;
  wishlistIds: number[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  toggleTheme: () => void;
  login: (email: string, password: string, remember?: boolean) => Promise<{ success: boolean; message: string; errors?: unknown }>;
  logout: () => Promise<void>;
  register: (payload: Record<string, string>) => Promise<{ success: boolean; message: string; data?: unknown }>;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addToCart: (payload: { product_id: number; quantity?: number; size?: string; color?: string }) => Promise<{ success: boolean; message: string }>;
  updateCartItem: (id: number, quantity: number) => Promise<void>;
  removeCartItem: (id: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<void>;
  isWishlisted: (productId: number) => boolean;
  setUser: (user: User | null) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem("loomify_theme") as Theme) || "light");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("loomify_theme", theme);
  }, [theme]);

  const refreshUser = useCallback(async () => {
    const res = await authService.me();
    if (res.success && res.data?.user) {
      setUser(res.data.user);
      localStorage.setItem("loomify_user", JSON.stringify(res.data.user));
    } else {
      setUser(null);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    const res = await cartService.get();
    if (res.success && res.data?.items) setCart(res.data.items);
  }, []);

  const refreshWishlist = useCallback(async () => {
    const res = await wishlistService.list();
    if (res.success && res.data?.items) {
      setWishlistIds(res.data.items.map((p: Product) => p.id));
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await refreshUser();
      await refreshCart();
      await refreshWishlist();
      setLoading(false);
    })();
  }, [refreshUser, refreshCart, refreshWishlist]);

  const login = async (email: string, password: string, remember = false) => {
    const res = await authService.login(email, password, remember);
    if (res.success && res.data?.user) {
      setUser(res.data.user);
      await refreshCart();
      await refreshWishlist();
    }
    return { success: !!res.success, message: res.message || "", errors: res.errors };
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setCart([]);
    setWishlistIds([]);
  };

  const register = async (payload: Record<string, string>) => {
    const res = await authService.register(payload);
    return { success: !!res.success, message: res.message || "", data: res.data };
  };

  const addToCart = async (payload: { product_id: number; quantity?: number; size?: string; color?: string }) => {
    const res = await cartService.add(payload);
    if (res.success) await refreshCart();
    return { success: !!res.success, message: res.message || "" };
  };

  const updateCartItem = async (id: number, quantity: number) => {
    await cartService.update(id, quantity);
    await refreshCart();
  };

  const removeCartItem = async (id: number) => {
    await cartService.remove(id);
    await refreshCart();
  };

  const toggleWishlist = async (productId: number) => {
    const res = await wishlistService.toggle(productId);
    if (res.success) {
      setWishlistIds((prev) =>
        res.data?.wishlisted ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)
      );
    }
  };

  const isWishlisted = (productId: number) => wishlistIds.includes(productId);

  const value = useMemo(
    () => ({
      user,
      loading,
      theme,
      cart,
      cartCount: cart.reduce((s, i) => s + i.quantity, 0),
      wishlistIds,
      searchQuery,
      setSearchQuery,
      toggleTheme: () => setTheme((t) => (t === "light" ? "dark" : "light")),
      login,
      logout,
      register,
      refreshUser,
      refreshCart,
      addToCart,
      updateCartItem,
      removeCartItem,
      toggleWishlist,
      isWishlisted,
      setUser,
    }),
    [user, loading, theme, cart, wishlistIds, searchQuery]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
