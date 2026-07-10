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
    try {
      const res = await authService.me();
      if (res.success && res.data?.user) {
        setUser(res.data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await cartService.get();
      if (res.success && res.data?.items) setCart(res.data.items);
    } catch {
      setCart([]);
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await wishlistService.list();
      if (res.success && res.data?.items) {
        setWishlistIds(res.data.items.map((p: Product) => p.id));
      }
    } catch {
      setWishlistIds([]);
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
    try {
      const res = await authService.login(email, password, remember);
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        await refreshCart();
        await refreshWishlist();
      }
      return { success: !!res.success, message: res.message || "", errors: res.errors };
    } catch (e) {
      return { success: false, message: e instanceof Error ? e.message : "Login failed." };
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore logout errors
    }
    setUser(null);
    setCart([]);
    setWishlistIds([]);
  };

  const register = async (payload: Record<string, string>) => {
    try {
      const res = await authService.register(payload);
      return { success: !!res.success, message: res.message || "", data: res.data };
    } catch (e) {
      return { success: false, message: e instanceof Error ? e.message : "Registration failed." };
    }
  };

  const addToCart = async (payload: { product_id: number; quantity?: number; size?: string; color?: string }) => {
    try {
      const res = await cartService.add(payload);
      if (res.success) await refreshCart();
      return { success: !!res.success, message: res.message || "" };
    } catch (e) {
      return { success: false, message: e instanceof Error ? e.message : "Failed to add to cart." };
    }
  };

  const updateCartItem = async (id: number, quantity: number) => {
    try {
      await cartService.update(id, quantity);
      await refreshCart();
    } catch (e) {
      console.error(e);
    }
  };

  const removeCartItem = async (id: number) => {
    try {
      await cartService.remove(id);
      await refreshCart();
    } catch (e) {
      console.error(e);
    }
  };

  const toggleWishlist = async (productId: number) => {
    try {
      const res = await wishlistService.toggle(productId);
      if (res.success) {
        setWishlistIds((prev) =>
          res.data?.wishlisted ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)
        );
      }
    } catch (e) {
      console.error(e);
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
