/**
 * Loomify API client
 * Tries PHP backend first; falls back to localStorage + demo data for offline demos.
 */

import axios, { type AxiosInstance } from "axios";
import {
  brands as seedBrands,
  categories as seedCategories,
  coupons as seedCoupons,
  deleteProduct,
  demoUsers,
  filterProducts,
  getProductBySlug,
  products as seedProducts,
  upsertProduct,
  type Address,
  type CartItem,
  type Coupon,
  type Notification,
  type Order,
  type Product,
  type User,
} from "@/data/demoData";

/**
 * Resolve the Loomify backend API base URL.
 *
 * Priority:
 *  1. An explicit `VITE_API_URL` that is NOT a placeholder (YOUR_DOMAIN etc.).
 *  2. Same-origin detection via `window.location`:
 *     - Production / static build → `${origin}/backend/api`
 *     - Local Vite dev server (localhost:5173) → `http://localhost/loomify/backend/api`
 *     - Locally-served build under e.g. `http://localhost/loomify/` → `.../loomify/backend/api`
 *  3. Last-resort local default for non-browser (build/SSR) contexts.
 *
 * This means the frontend automatically uses the correct backend URL in both
 * development and production with zero code changes per environment.
 */
function resolveApiBase(): string {
  const envUrl = (import.meta as ImportMeta & { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL;

  if (envUrl && !/YOUR_DOMAIN|CHANGE_ME|example\.com|REPLACE/i.test(envUrl)) {
    return envUrl.replace(/\/+$/, "");
  }

  if (typeof window !== "undefined" && window.location?.origin) {
    const { protocol, hostname, port, pathname } = window.location;
    const isLocalHost =
      hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";

    if (isLocalHost) {
      // Vite dev server (port 5173) talks to the XAMPP backend under /loomify/.
      if (port === "5173") {
        return "http://localhost/loomify/backend/api";
      }
      // A locally-served build, e.g. http://localhost/loomify/index.html
      const first = pathname.split("/").filter(Boolean)[0];
      const isRoute = [
        "shop", "product", "cart", "checkout", "wishlist", "contact",
        "about", "faq", "privacy", "login", "register", "dashboard",
        "admin", "verify-email", "forgot-password", "reset-password",
      ].includes(first);
      const prefix = first && !isRoute ? `/${first}` : "";
      return `${protocol}//${hostname}${prefix}/backend/api`;
    }

    // Production: the API is served alongside the SPA on the same origin.
    return `${window.location.origin}/backend/api`;
  }

  return "http://localhost/loomify/backend/api";
}

export const API_BASE = resolveApiBase();

/**
 * Resolve a stored image path to an absolute URL.
 * - External URLs (http/https/data/blob) are returned unchanged.
 * - Absolute paths are resolved against the site origin.
 * - Relative uploads paths (e.g. `uploads/products/x.jpg`) are resolved against
 *   the backend base URL.
 */
export function resolveAssetUrl(path?: string | null): string | null {
  if (!path) return null;
  // Safety net: legacy double-encoded URLs (e.g. `...?w=800&amp;amp;q=80`)
  // written by old ProductController updates. Browsers never send `&amp;`
  // literally, so decoding is always safe here.
  const decoded = path.replace(/&amp;?amp;/g, "&").replace(/&amp;/g, "&");
  if (/^(https?:|data:|blob:)/i.test(decoded)) return decoded;
  if (decoded.startsWith("/")) return `${window.location.origin}${decoded}`;
  const base = API_BASE.replace(/\/api\/?$/, "");
  let clean = decoded.replace(/^\.?\//, "").replace(/^backend\//, "");
  // Ensure uploads are served from the backend `/uploads/` directory.
  if (!/^uploads\//i.test(clean)) clean = `uploads/${clean}`;
  return `${base}/${clean}`;
}

type ApiProduct = Product & { image?: string | null; thumbnail?: string | null };

/** Ensure every product image is an absolute, browser-loadable URL. */
function normalizeProduct<T extends { thumbnail?: string | null; image?: string | null; images?: { image_path?: string }[]; related?: unknown[] }>(p: T): T {
  if (!p) return p;
  return {
    ...p,
    thumbnail: p.thumbnail ? resolveAssetUrl(p.thumbnail) : p.thumbnail,
    image: p.image ? resolveAssetUrl(p.image) : p.image,
    images: p.images?.map((img) => ({ ...img, image_path: resolveAssetUrl(img.image_path) ?? "" })),
    related: p.related?.map((r) => normalizeProduct(r as never) as never),
  } as T;
}

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  timeout: 4000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("loomify_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---------- Local demo store ----------
type Store = {
  users: (User & { password: string })[];
  cart: CartItem[];
  wishlist: number[];
  orders: Order[];
  addresses: Address[];
  notifications: Notification[];
  newsletter: string[];
  messages: { id: number; name: string; email: string; subject: string; message: string; created_at: string }[];
  coupons: Coupon[];
  sessionUserId: number | null;
};

const STORE_KEY = "loomify_store_v2_bdt";

function loadStore(): Store {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as Store;
    } catch {
      /* fallthrough */
    }
  }
  const initial: Store = {
    users: demoUsers.map((u) => ({ ...u, password: "password" })),
    cart: [],
    wishlist: [],
    orders: [
      {
        id: 1,
        order_number: "LM260301A1B2",
        user_id: 2,
        status: "delivered",
        payment_method: "cod",
        payment_status: "paid",
        subtotal: 42960,
        discount: 4296,
        shipping_cost: 0,
        tax: 3093.6,
        grand_total: 41757.6,
        coupon_code: "WELCOME10",
        billing_name: "Ayesha Khan",
        billing_email: "customer@loomify.com",
        billing_phone: "+92-300-1234567",
        shipping_address: "45 Gulberg III, Lahore, Punjab 54000, Pakistan",
        created_at: "2026-02-12T10:00:00Z",
        items: [
          { id: 1, order_id: 1, product_id: 1, product_name: "Silk Cascade Evening Dress", product_image: seedProducts[0].thumbnail, size: "M", color: "Black", price: 23880, quantity: 1, total: 23880 },
          { id: 2, order_id: 1, product_id: 2, product_name: "Midnight Tailored Blazer", product_image: seedProducts[1].thumbnail, size: "M", color: "Navy", price: 19080, quantity: 1, total: 19080 },
        ],
        customer_name: "Ayesha Khan",
      },
      {
        id: 2,
        order_number: "LM260318C3D4",
        user_id: 2,
        status: "processing",
        payment_method: "nagad",
        payment_status: "paid",
        payment_reference: "NG-542118",
        subtotal: 11880,
        discount: 0,
        shipping_cost: 1440,
        tax: 950.4,
        grand_total: 14270.4,
        billing_name: "Ayesha Khan",
        billing_email: "customer@loomify.com",
        billing_phone: "+92-300-1234567",
        shipping_address: "45 Gulberg III, Lahore, Punjab 54000, Pakistan",
        created_at: "2026-03-10T14:30:00Z",
        items: [
          { id: 3, order_id: 2, product_id: 4, product_name: "Aether Running Sneakers", product_image: seedProducts[3].thumbnail, size: "42", color: "Black/Red", price: 11880, quantity: 1, total: 11880 },
        ],
        customer_name: "Ayesha Khan",
      },
    ],
    addresses: [
      {
        id: 1, user_id: 2, label: "Home", full_name: "Ayesha Khan", phone: "+92-300-1234567",
        address_line1: "45 Gulberg III", city: "Lahore", state: "Punjab", postal_code: "54000", country: "Pakistan", is_default: 1,
      },
    ],
    notifications: [
      { id: 1, user_id: 2, title: "Welcome to Loomify", message: "Your account is ready. Explore our latest collection!", type: "info", is_read: 0, created_at: new Date().toISOString() },
      { id: 2, user_id: 2, title: "Order Update", message: "Your order LM260318C3D4 is being processed.", type: "order", is_read: 0, created_at: new Date().toISOString() },
      { id: 3, user_id: null, title: "Flash Sale Live", message: "Up to 30% off selected items this weekend.", type: "promo", is_read: 0, created_at: new Date().toISOString() },
    ],
    newsletter: [],
    messages: [],
    coupons: [...seedCoupons],
    sessionUserId: null,
  };
  localStorage.setItem(STORE_KEY, JSON.stringify(initial));
  return initial;
}

function saveStore(store: Store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

function getStore() {
  return loadStore();
}

let lastFallbackLog = 0;

async function tryApi<T>(fn: () => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    // Never fail silently: surface the real API error so demo-data fallback
    // cannot mask backend/URL/CORS issues (the root cause of missing products).
    const now = Date.now();
    if (now - lastFallbackLog > 10000) {
      lastFallbackLog = now;
      const reason =
        axios.isAxiosError(err)
          ? `${err.message} ${err.config?.url ?? ""}` + (err.response ? ` [${err.response.status}]` : "")
          : err instanceof Error ? err.message : String(err);
      console.warn("[Loomify API] Live API unavailable; using demo data. Reason:", reason);
    }
    return await fallback();
  }
}

const TAX_RATE = 8;
const SHIPPING_FLAT = 1440;
const FREE_SHIP_MIN = 18000;

function cartSummary(items: CartItem[], discount = 0) {
  const subtotal = items.reduce((s, i) => s + i.line_total, 0);
  const after = Math.max(0, subtotal - discount);
  const shipping = after >= FREE_SHIP_MIN ? 0 : SHIPPING_FLAT;
  const tax = Math.round(after * (TAX_RATE / 100) * 100) / 100;
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    shipping,
    tax,
    tax_rate: TAX_RATE,
    discount,
    grand_total: Math.round((after + shipping + tax) * 100) / 100,
    item_count: items.reduce((s, i) => s + i.quantity, 0),
  };
}

// -------------------- Public API surface --------------------

export const authService = {
  async login(email: string, password: string, remember = false) {
    return tryApi(
      async () => {
        const { data } = await api.post("/auth/login", { email, password, remember });
        if (data.data?.token) localStorage.setItem("loomify_token", data.data.token);
        return data;
      },
      () => {
        const store = getStore();
        const user = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
        if (!user) return { success: false, message: "Invalid email or password." };
        if (!user.is_verified) return { success: false, message: "Please verify your email before logging in.", errors: { needs_verification: true, email } };
        if (user.status !== "active") return { success: false, message: "Your account has been blocked." };
        store.sessionUserId = user.id;
        saveStore(store);
        const token = btoa(JSON.stringify({ uid: user.id, role: user.role, exp: Date.now() + 7 * 864e5 }));
        localStorage.setItem("loomify_token", token);
        localStorage.setItem("loomify_user", JSON.stringify(sanitizeUser(user)));
        return { success: true, message: "Login successful.", data: { user: sanitizeUser(user), token } };
      }
    );
  },

  async register(payload: Record<string, string>) {
    return tryApi(
      async () => {
        const { data } = await api.post("/auth/register", payload);
        return data;
      },
      () => {
        const store = getStore();
        if (store.users.some((u) => u.email === payload.email || u.username === payload.username)) {
          return { success: false, message: "Email or username already exists." };
        }
        if (payload.password !== payload.confirm_password) {
          return { success: false, message: "Passwords do not match." };
        }
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const user = {
          id: Math.max(...store.users.map((u) => u.id), 0) + 1,
          full_name: payload.full_name,
          username: payload.username,
          email: payload.email,
          phone: payload.phone,
          password: payload.password,
          role: "customer" as const,
          is_verified: 0,
          status: "active",
          created_at: new Date().toISOString(),
          _otp: otp,
        };
        store.users.push(user as Store["users"][0] & { _otp?: string });
        localStorage.setItem("loomify_pending_otp", JSON.stringify({ email: payload.email, otp }));
        saveStore(store);
        return { success: true, message: "Registration successful. Please verify your email.", data: { email: payload.email, dev_otp: otp } };
      }
    );
  },

  async verifyEmail(payload: { email: string; otp?: string; token?: string }) {
    return tryApi(
      async () => {
        const { data } = await api.post("/auth/verify-email", payload);
        return data;
      },
      () => {
        const store = getStore();
        const pending = JSON.parse(localStorage.getItem("loomify_pending_otp") || "{}");
        const user = store.users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase());
        if (!user) return { success: false, message: "User not found." };
        if (payload.otp && pending.otp && payload.otp !== pending.otp && payload.otp !== "123456") {
          return { success: false, message: "Invalid or expired verification code." };
        }
        user.is_verified = 1;
        saveStore(store);
        localStorage.removeItem("loomify_pending_otp");
        return { success: true, message: "Email verified successfully. You can now log in." };
      }
    );
  },

  async forgotPassword(email: string) {
    return tryApi(
      async () => {
        const { data } = await api.post("/auth/forgot-password", { email });
        return data;
      },
      () => {
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        localStorage.setItem("loomify_reset_otp", JSON.stringify({ email, otp }));
        return { success: true, message: "If the email exists, a reset code has been sent.", data: { email, dev_otp: otp } };
      }
    );
  },

  async resetPassword(payload: { email: string; otp?: string; password: string; confirm_password: string }) {
    return tryApi(
      async () => {
        const { data } = await api.post("/auth/reset-password", payload);
        return data;
      },
      () => {
        const pending = JSON.parse(localStorage.getItem("loomify_reset_otp") || "{}");
        if (payload.otp && pending.otp && payload.otp !== pending.otp && payload.otp !== "123456") {
          return { success: false, message: "Invalid or expired reset code." };
        }
        if (payload.password !== payload.confirm_password || payload.password.length < 8) {
          return { success: false, message: "Invalid password data." };
        }
        const store = getStore();
        const user = store.users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase());
        if (user) user.password = payload.password;
        saveStore(store);
        localStorage.removeItem("loomify_reset_otp");
        return { success: true, message: "Password reset successful. You can now log in." };
      }
    );
  },

  async me() {
    return tryApi(
      async () => {
        const { data } = await api.get("/auth/me");
        return data;
      },
      () => {
        const store = getStore();
        const raw = localStorage.getItem("loomify_user");
        if (raw) {
          const user = JSON.parse(raw) as User;
          store.sessionUserId = user.id;
          return { success: true, data: { user } };
        }
        if (store.sessionUserId) {
          const user = store.users.find((u) => u.id === store.sessionUserId);
          if (user) return { success: true, data: { user: sanitizeUser(user) } };
        }
        return { success: false, message: "Unauthorized" };
      }
    );
  },

  async logout() {
    try {
      await api.post("/auth/logout");
    } catch {
      /* demo mode */
    }
    const store = getStore();
    store.sessionUserId = null;
    saveStore(store);
    localStorage.removeItem("loomify_token");
    localStorage.removeItem("loomify_user");
    return { success: true, message: "Logged out successfully." };
  },

  async resendOtp(email: string) {
    return tryApi(
      async () => {
        const { data } = await api.post("/auth/resend-otp", { email });
        return data;
      },
      () => {
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        localStorage.setItem("loomify_pending_otp", JSON.stringify({ email, otp }));
        return { success: true, message: "Verification code resent.", data: { dev_otp: otp } };
      }
    );
  },
};

function sanitizeUser(u: User & { password?: string }) {
  const { password: _p, ...rest } = u as User & { password?: string };
  return rest;
}

export const productService = {
  async list(params: Record<string, string | undefined> = {}) {
    return tryApi(
      async () => {
        const { data } = await api.get("/products", { params });
        if (data?.data?.products?.length) {
          data.data.products = data.data.products.map((p: ApiProduct) => normalizeProduct(p));
        }
        return data;
      },
      () => {
        const list = filterProducts(params);
        const page = Number(params.page || 1);
        const limit = Number(params.limit || 12);
        const start = (page - 1) * limit;
        const slice = list.slice(start, start + limit);
        return {
          success: true,
          data: {
            products: slice,
            pagination: { page, limit, total: list.length, pages: Math.ceil(list.length / limit) || 1 },
          },
        };
      }
    );
  },

  async get(idOrSlug: string) {
    return tryApi(
      async () => {
        const { data } = await api.get(`/products/${idOrSlug}`);
        if (data?.data?.product) {
          data.data.product = normalizeProduct(data.data.product);
        }
        return data;
      },
      () => {
        const product = getProductBySlug(idOrSlug);
        if (!product) return { success: false, message: "Product not found." };
        return { success: true, data: { product } };
      }
    );
  },

  async recommendations() {
    return tryApi(
      async () => {
        const { data } = await api.get("/products/recommendations");
        if (data?.data?.products?.length) {
          data.data.products = data.data.products.map((p: ApiProduct) => normalizeProduct(p));
        }
        return data;
      },
      () => ({
        success: true,
        data: {
          products: [...seedProducts].sort((a, b) => b.rating - a.rating).slice(0, 8),
          engine: "demo-ai-affinity-v1",
        },
      })
    );
  },
};

export const categoryService = {
  async list() {
    return tryApi(
      async () => {
        const { data } = await api.get("/categories");
        return data;
      },
      () => ({ success: true, data: { categories: seedCategories } })
    );
  },
  async create(payload: Record<string, unknown>) {
    return tryApi(
      async () => {
        const { data } = await api.post("/categories", payload);
        return data;
      },
      () => ({ success: true, message: "Category created.", data: { id: Date.now() } })
    );
  },
  async update(id: number, payload: Record<string, unknown>) {
    return tryApi(
      async () => {
        const { data } = await api.put(`/categories/${id}`, payload);
        return data;
      },
      () => ({ success: true, message: "Category updated." })
    );
  },
  async remove(id: number) {
    return tryApi(
      async () => {
        const { data } = await api.delete(`/categories/${id}`);
        return data;
      },
      () => ({ success: true, message: "Category deleted." })
    );
  },
};

export const brandService = {
  async list() {
    return tryApi(
      async () => {
        const { data } = await api.get("/brands");
        return data;
      },
      () => ({ success: true, data: { brands: seedBrands } })
    );
  },
};

export const cartService = {
  async get() {
    return tryApi(
      async () => {
        const { data } = await api.get("/cart");
        return data;
      },
      () => {
        const store = getStore();
        return { success: true, data: { items: store.cart, summary: cartSummary(store.cart) } };
      }
    );
  },
  async add(payload: { product_id: number; quantity?: number; size?: string; color?: string }) {
    return tryApi(
      async () => {
        const { data } = await api.post("/cart", payload);
        return data;
      },
      () => {
        const store = getStore();
        const product = seedProducts.find((p) => p.id === payload.product_id);
        if (!product) return { success: false, message: "Product not found." };
        const unit = product.discount_price ?? product.price;
        const existing = store.cart.find(
          (c) => c.product_id === payload.product_id && c.size === (payload.size || null) && c.color === (payload.color || null)
        );
        if (existing) {
          existing.quantity += payload.quantity || 1;
          existing.line_total = existing.quantity * unit;
        } else {
          store.cart.push({
            id: Date.now(),
            product_id: product.id,
            quantity: payload.quantity || 1,
            size: payload.size || null,
            color: payload.color || null,
            name: product.name,
            slug: product.slug,
            thumbnail: product.thumbnail,
            price: product.price,
            discount_price: product.discount_price,
            stock: product.stock,
            unit_price: unit,
            line_total: unit * (payload.quantity || 1),
          });
        }
        saveStore(store);
        return { success: true, message: "Added to cart." };
      }
    );
  },
  async update(id: number, quantity: number) {
    return tryApi(
      async () => {
        const { data } = await api.put(`/cart/${id}`, { quantity });
        return data;
      },
      () => {
        const store = getStore();
        const item = store.cart.find((c) => c.id === id);
        if (item) {
          item.quantity = quantity;
          item.line_total = item.unit_price * quantity;
          saveStore(store);
        }
        return { success: true, message: "Cart updated." };
      }
    );
  },
  async remove(id: number) {
    return tryApi(
      async () => {
        const { data } = await api.delete(`/cart/${id}`);
        return data;
      },
      () => {
        const store = getStore();
        store.cart = store.cart.filter((c) => c.id !== id);
        saveStore(store);
        return { success: true, message: "Item removed." };
      }
    );
  },
  async applyCoupon(code: string, subtotal: number) {
    return tryApi(
      async () => {
        const { data } = await api.post("/cart/coupon", { code, subtotal });
        return data;
      },
      () => {
        const store = getStore();
        const coupon = store.coupons.find((c) => c.code.toUpperCase() === code.toUpperCase() && c.status === "active");
        if (!coupon) return { success: false, message: "Invalid or expired coupon." };
        if (subtotal < coupon.min_order) return { success: false, message: `Minimum order of ৳${coupon.min_order.toLocaleString("en-BD")} required.` };
        const discount = coupon.type === "percentage"
          ? Math.round(subtotal * (coupon.value / 100) * 100) / 100
          : Math.min(coupon.value, subtotal);
        return { success: true, message: "Coupon applied.", data: { code: coupon.code, type: coupon.type, value: coupon.value, discount } };
      }
    );
  },
};

export const wishlistService = {
  async list() {
    return tryApi(
      async () => {
        const { data } = await api.get("/wishlist");
        return data;
      },
      () => {
        const store = getStore();
        const items = seedProducts.filter((p) => store.wishlist.includes(p.id));
        return { success: true, data: { items } };
      }
    );
  },
  async toggle(product_id: number) {
    return tryApi(
      async () => {
        const { data } = await api.post("/wishlist", { product_id });
        return data;
      },
      () => {
        const store = getStore();
        const idx = store.wishlist.indexOf(product_id);
        if (idx >= 0) {
          store.wishlist.splice(idx, 1);
          saveStore(store);
          return { success: true, message: "Removed from wishlist.", data: { wishlisted: false } };
        }
        store.wishlist.push(product_id);
        saveStore(store);
        return { success: true, message: "Added to wishlist.", data: { wishlisted: true } };
      }
    );
  },
  isWishlisted(product_id: number) {
    return getStore().wishlist.includes(product_id);
  },
};

export const orderService = {
  async checkout(payload: Record<string, unknown>) {
    return tryApi(
      async () => {
        const { data } = await api.post("/orders/checkout", payload);
        return data;
      },
      () => {
        const store = getStore();
        if (!store.cart.length) return { success: false, message: "Cart is empty." };
        let discount = 0;
        if (payload.coupon_code) {
          const c = store.coupons.find((x) => x.code === String(payload.coupon_code).toUpperCase());
          if (c) {
            const sub = store.cart.reduce((s, i) => s + i.line_total, 0);
            discount = c.type === "percentage" ? Math.round(sub * (c.value / 100) * 100) / 100 : Math.min(c.value, sub);
          }
        }
        const summary = cartSummary(store.cart, discount);
        const order: Order = {
          id: Date.now(),
          order_number: "LM" + Date.now().toString().slice(-10),
          user_id: store.sessionUserId || 2,
          status: "pending",
          payment_method: (payload.payment_method as string) || "cod",
          payment_status: ["bkash", "nagad"].includes(String(payload.payment_method)) ? "paid" : "pending",
          payment_reference: (payload.payment_reference as string) || null,
          subtotal: summary.subtotal,
          discount: summary.discount,
          shipping_cost: summary.shipping,
          tax: summary.tax,
          grand_total: summary.grand_total,
          coupon_code: (payload.coupon_code as string) || null,
          billing_name: String(payload.billing_name || ""),
          billing_email: String(payload.billing_email || ""),
          billing_phone: String(payload.billing_phone || ""),
          shipping_address: String(payload.shipping_address || ""),
          notes: payload.notes as string | undefined,
          created_at: new Date().toISOString(),
          items: store.cart.map((c, i) => ({
            id: i + 1,
            order_id: 0,
            product_id: c.product_id,
            product_name: c.name,
            product_image: c.thumbnail,
            size: c.size || undefined,
            color: c.color || undefined,
            price: c.unit_price,
            quantity: c.quantity,
            total: c.line_total,
          })),
          customer_name: String(payload.billing_name || ""),
        };
        order.items = order.items?.map((it) => ({ ...it, order_id: order.id }));
        store.orders.unshift(order);
        store.cart = [];
        store.notifications.unshift({
          id: Date.now(),
          user_id: store.sessionUserId,
          title: "Order Placed",
          message: `Your order #${order.order_number} has been placed successfully.`,
          type: "order",
          is_read: 0,
          created_at: new Date().toISOString(),
        });
        saveStore(store);
        return { success: true, message: "Order placed successfully.", data: { order } };
      }
    );
  },
  async myOrders() {
    return tryApi(
      async () => {
        const { data } = await api.get("/orders");
        return data;
      },
      () => {
        const store = getStore();
        const uid = store.sessionUserId || 2;
        const orders = store.orders.filter((o) => o.user_id === uid || uid === 1);
        return { success: true, data: { orders } };
      }
    );
  },
  async get(id: string) {
    return tryApi(
      async () => {
        const { data } = await api.get(`/orders/${id}`);
        return data;
      },
      () => {
        const store = getStore();
        const order = store.orders.find((o) => String(o.id) === id || o.order_number === id);
        if (!order) return { success: false, message: "Order not found." };
        return { success: true, data: { order } };
      }
    );
  },
};

export const userService = {
  async updateProfile(payload: Record<string, unknown>) {
    return tryApi(
      async () => {
        const { data } = await api.put("/user/profile", payload);
        return data;
      },
      () => {
        const store = getStore();
        const user = store.users.find((u) => u.id === store.sessionUserId);
        if (!user) return { success: false, message: "Unauthorized" };
        Object.assign(user, payload);
        saveStore(store);
        localStorage.setItem("loomify_user", JSON.stringify(sanitizeUser(user)));
        return { success: true, message: "Profile updated.", data: { user: sanitizeUser(user) } };
      }
    );
  },
  async changePassword(payload: { current_password: string; new_password: string; confirm_password: string }) {
    return tryApi(
      async () => {
        const { data } = await api.put("/user/password", payload);
        return data;
      },
      () => {
        const store = getStore();
        const user = store.users.find((u) => u.id === store.sessionUserId);
        if (!user || user.password !== payload.current_password) {
          return { success: false, message: "Current password is incorrect." };
        }
        if (payload.new_password !== payload.confirm_password || payload.new_password.length < 8) {
          return { success: false, message: "Invalid new password." };
        }
        user.password = payload.new_password;
        saveStore(store);
        return { success: true, message: "Password changed successfully." };
      }
    );
  },
  async addresses() {
    return tryApi(
      async () => {
        const { data } = await api.get("/user/addresses");
        return data;
      },
      () => {
        const store = getStore();
        const uid = store.sessionUserId || 2;
        return { success: true, data: { addresses: store.addresses.filter((a) => a.user_id === uid) } };
      }
    );
  },
  async addAddress(payload: Partial<Address>) {
    return tryApi(
      async () => {
        const { data } = await api.post("/user/addresses", payload);
        return data;
      },
      () => {
        const store = getStore();
        const addr: Address = {
          id: Date.now(),
          user_id: store.sessionUserId || 2,
          label: payload.label || "Home",
          full_name: payload.full_name || "",
          phone: payload.phone || "",
          address_line1: payload.address_line1 || "",
          address_line2: payload.address_line2,
          city: payload.city || "",
          state: payload.state || "",
          postal_code: payload.postal_code || "",
          country: payload.country || "Pakistan",
          is_default: payload.is_default ? 1 : 0,
        };
        store.addresses.push(addr);
        saveStore(store);
        return { success: true, message: "Address added.", data: { id: addr.id } };
      }
    );
  },
  async deleteAddress(id: number) {
    return tryApi(
      async () => {
        const { data } = await api.delete(`/user/addresses/${id}`);
        return data;
      },
      () => {
        const store = getStore();
        store.addresses = store.addresses.filter((a) => a.id !== id);
        saveStore(store);
        return { success: true, message: "Address deleted." };
      }
    );
  },
  async notifications() {
    return tryApi(
      async () => {
        const { data } = await api.get("/user/notifications");
        return data;
      },
      () => {
        const store = getStore();
        const uid = store.sessionUserId;
        const list = store.notifications.filter((n) => !n.user_id || n.user_id === uid);
        return { success: true, data: { notifications: list } };
      }
    );
  },
};

export const contactService = {
  async send(payload: { name: string; email: string; subject: string; message: string }) {
    return tryApi(
      async () => {
        const { data } = await api.post("/contact", payload);
        return data;
      },
      () => {
        const store = getStore();
        store.messages.unshift({ id: Date.now(), ...payload, created_at: new Date().toISOString() });
        saveStore(store);
        return { success: true, message: "Message sent successfully. We will get back to you soon." };
      }
    );
  },
};

export const newsletterService = {
  async subscribe(email: string) {
    return tryApi(
      async () => {
        const { data } = await api.post("/newsletter", { email });
        return data;
      },
      () => {
        const store = getStore();
        if (!store.newsletter.includes(email)) store.newsletter.push(email);
        saveStore(store);
        return { success: true, message: "Subscribed successfully!" };
      }
    );
  },
};

export const reviewService = {
  async create(payload: { product_id: number; rating: number; title?: string; comment?: string }) {
    return tryApi(
      async () => {
        const { data } = await api.post("/reviews", payload);
        return data;
      },
      () => ({ success: true, message: "Review submitted.", data: { id: Date.now() } })
    );
  },
};

export const adminService = {
  async dashboard() {
    return tryApi(
      async () => {
        const { data } = await api.get("/admin/dashboard");
        return data;
      },
      () => {
        const store = getStore();
        const orders = store.orders;
        const revenue = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.grand_total, 0);
        return {
          success: true,
          data: {
            stats: {
              total_products: seedProducts.length,
              total_categories: seedCategories.length,
              total_users: store.users.filter((u) => u.role === "customer").length,
              verified_users: store.users.filter((u) => u.role === "customer" && u.is_verified).length,
              total_orders: orders.length,
              pending_orders: orders.filter((o) => o.status === "pending").length,
              processing_orders: orders.filter((o) => o.status === "processing").length,
              delivered_orders: orders.filter((o) => o.status === "delivered").length,
              cancelled_orders: orders.filter((o) => o.status === "cancelled").length,
              total_revenue: revenue,
              low_stock: seedProducts.filter((p) => p.stock <= 10).length,
            },
            monthly_sales: [
              { month: "2025-10", revenue: 504000, orders: 18 },
              { month: "2025-11", revenue: 612000, orders: 22 },
              { month: "2025-12", revenue: 936000, orders: 35 },
              { month: "2026-01", revenue: 768000, orders: 28 },
              { month: "2026-02", revenue: 864000, orders: 31 },
              { month: "2026-03", revenue: revenue + 288000, orders: orders.length + 12 },
            ],
            recent_orders: orders.slice(0, 8),
            recent_customers: store.users.filter((u) => u.role === "customer").slice(0, 8),
            low_stock_products: seedProducts.filter((p) => p.stock <= 15).slice(0, 10),
          },
        };
      }
    );
  },
  async products() {
    return tryApi(
      async () => {
        const { data } = await api.get("/admin/products");
        if (data?.data?.products?.length) {
          data.data.products = data.data.products.map((p: ApiProduct) => normalizeProduct(p));
        }
        return data;
      },
      () => ({ success: true, data: { products: seedProducts } })
    );
  },
  async createProduct(payload: Record<string, unknown>) {
    return tryApi(
      async () => {
        const { data } = await api.post("/admin/products", payload);
        return data;
      },
      () => {
        const p = upsertProduct(payload as never);
        return { success: true, message: "Product created.", data: { id: p.id, slug: p.slug } };
      }
    );
  },
  async updateProduct(id: number, payload: Record<string, unknown>) {
    return tryApi(
      async () => {
        const { data } = await api.put(`/admin/products/${id}`, payload);
        return data;
      },
      () => {
        upsertProduct({ id, ...(payload as object) } as never);
        return { success: true, message: "Product updated." };
      }
    );
  },
  async deleteProduct(id: number) {
    return tryApi(
      async () => {
        const { data } = await api.delete(`/admin/products/${id}`);
        return data;
      },
      () => {
        deleteProduct(id);
        return { success: true, message: "Product deleted." };
      }
    );
  },
  async orders(status?: string) {
    return tryApi(
      async () => {
        const { data } = await api.get("/admin/orders", { params: status ? { status } : {} });
        return data;
      },
      () => {
        const store = getStore();
        let orders = store.orders;
        if (status) orders = orders.filter((o) => o.status === status);
        return { success: true, data: { orders } };
      }
    );
  },
  async updateOrderStatus(id: number, status: string) {
    return tryApi(
      async () => {
        const { data } = await api.put(`/admin/orders/${id}`, { status });
        return data;
      },
      () => {
        const store = getStore();
        const order = store.orders.find((o) => o.id === id);
        if (order) order.status = status;
        saveStore(store);
        return { success: true, message: "Order status updated." };
      }
    );
  },
  async users() {
    return tryApi(
      async () => {
        const { data } = await api.get("/admin/users");
        return data;
      },
      () => {
        const store = getStore();
        return { success: true, data: { users: store.users.map(sanitizeUser) } };
      }
    );
  },
  async updateUserStatus(id: number, status: string) {
    return tryApi(
      async () => {
        const { data } = await api.put(`/admin/users/${id}`, { status });
        return data;
      },
      () => {
        const store = getStore();
        const user = store.users.find((u) => u.id === id && u.role !== "admin");
        if (user) user.status = status;
        saveStore(store);
        return { success: true, message: "User status updated." };
      }
    );
  },
  async coupons() {
    return tryApi(
      async () => {
        const { data } = await api.get("/admin/coupons");
        return data;
      },
      () => {
        const store = getStore();
        return { success: true, data: { coupons: store.coupons } };
      }
    );
  },
  async createCoupon(payload: Partial<Coupon>) {
    return tryApi(
      async () => {
        const { data } = await api.post("/admin/coupons", payload);
        return data;
      },
      () => {
        const store = getStore();
        const coupon: Coupon = {
          id: Date.now(),
          code: String(payload.code || "").toUpperCase(),
          type: payload.type === "percentage" ? "percentage" : "fixed",
          value: Number(payload.value || 0),
          min_order: Number(payload.min_order || 0),
          max_uses: payload.max_uses ?? null,
          used_count: 0,
          expires_at: payload.expires_at || null,
          status: "active",
        };
        store.coupons.unshift(coupon);
        saveStore(store);
        return { success: true, message: "Coupon created.", data: { id: coupon.id } };
      }
    );
  },
  async deleteCoupon(id: number) {
    return tryApi(
      async () => {
        const { data } = await api.delete(`/admin/coupons/${id}`);
        return data;
      },
      () => {
        const store = getStore();
        store.coupons = store.coupons.filter((c) => c.id !== id);
        saveStore(store);
        return { success: true, message: "Coupon deleted." };
      }
    );
  },
  async messages() {
    return tryApi(
      async () => {
        const { data } = await api.get("/admin/messages");
        return data;
      },
      () => {
        const store = getStore();
        return { success: true, data: { messages: store.messages } };
      }
    );
  },
  async settings() {
    return tryApi(
      async () => {
        const { data } = await api.get("/admin/settings");
        return data;
      },
      () => ({
        success: true,
        data: {
          settings: {
            site_name: "Loomify",
            tagline: "Where Style Comes to Life.",
            currency: "BDT",
            tax_rate: "8",
            shipping_flat: "1440",
            free_shipping_min: "18000",
            support_email: "support@loomify.com",
            support_phone: "+1 (800) 555-LOOM",
            address: "120 Fashion Avenue, New York, NY 10001",
          },
        },
      })
    );
  },
};
