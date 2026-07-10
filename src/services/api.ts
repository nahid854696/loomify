import axios, { type AxiosInstance } from "axios";

const API_BASE =
  (typeof import.meta !== "undefined" &&
    (import.meta as ImportMeta & { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL) ||
  "http://localhost/loomify/backend/api";

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("loomify_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || "Network error";
    return Promise.reject(new Error(message));
  }
);

export const authService = {
  async login(email: string, password: string, remember = false) {
    const { data } = await api.post("/auth/login", { email, password, remember });
    if (data.data?.token) localStorage.setItem("loomify_token", data.data.token);
    return data;
  },

  async register(payload: Record<string, string>) {
    const { data } = await api.post("/auth/register", payload);
    return data;
  },

  async verifyEmail(payload: { email: string; otp?: string; token?: string }) {
    const { data } = await api.post("/auth/verify-email", payload);
    return data;
  },

  async forgotPassword(email: string) {
    const { data } = await api.post("/auth/forgot-password", { email });
    return data;
  },

  async resetPassword(payload: { email: string; otp?: string; password: string; confirm_password: string }) {
    const { data } = await api.post("/auth/reset-password", payload);
    return data;
  },

  async me() {
    const { data } = await api.get("/auth/me");
    return data;
  },

  async logout() {
    const { data } = await api.post("/auth/logout");
    localStorage.removeItem("loomify_token");
    return data;
  },

  async resendOtp(email: string) {
    const { data } = await api.post("/auth/resend-otp", { email });
    return data;
  },
};

export const productService = {
  async list(params: Record<string, string | undefined> = {}) {
    const { data } = await api.get("/products", { params });
    return data;
  },

  async get(idOrSlug: string) {
    const { data } = await api.get(`/products/${encodeURIComponent(idOrSlug)}`);
    return data;
  },

  async recommendations() {
    const { data } = await api.get("/products/recommendations");
    return data;
  },
};

export const categoryService = {
  async list() {
    const { data } = await api.get("/categories");
    return data;
  },
  async create(payload: Record<string, unknown>) {
    const { data } = await api.post("/categories", payload);
    return data;
  },
  async update(id: number, payload: Record<string, unknown>) {
    const { data } = await api.put(`/categories/${id}`, payload);
    return data;
  },
  async remove(id: number) {
    const { data } = await api.delete(`/categories/${id}`);
    return data;
  },
};

export const brandService = {
  async list() {
    const { data } = await api.get("/brands");
    return data;
  },
};

export const cartService = {
  async get() {
    const { data } = await api.get("/cart");
    return data;
  },
  async add(payload: { product_id: number; quantity?: number; size?: string; color?: string }) {
    const { data } = await api.post("/cart", payload);
    return data;
  },
  async update(id: number, quantity: number) {
    const { data } = await api.put(`/cart/${id}`, { quantity });
    return data;
  },
  async remove(id: number) {
    const { data } = await api.delete(`/cart/${id}`);
    return data;
  },
  async clear() {
    const { data } = await api.delete("/cart/clear");
    return data;
  },
  async applyCoupon(code: string, subtotal: number) {
    const { data } = await api.post("/cart/coupon", { code, subtotal });
    return data;
  },
};

export const wishlistService = {
  async list() {
    const { data } = await api.get("/wishlist");
    return data;
  },
  async toggle(product_id: number) {
    const { data } = await api.post("/wishlist", { product_id });
    return data;
  },
};

export const orderService = {
  async checkout(payload: Record<string, unknown>) {
    const { data } = await api.post("/orders/checkout", payload);
    return data;
  },
  async myOrders() {
    const { data } = await api.get("/orders");
    return data;
  },
  async get(id: string) {
    const { data } = await api.get(`/orders/${encodeURIComponent(id)}`);
    return data;
  },
};

export const userService = {
  async updateProfile(payload: Record<string, unknown>) {
    const { data } = await api.put("/user/profile", payload);
    return data;
  },
  async changePassword(payload: { current_password: string; new_password: string; confirm_password: string }) {
    const { data } = await api.put("/user/password", payload);
    return data;
  },
  async addresses() {
    const { data } = await api.get("/user/addresses");
    return data;
  },
  async addAddress(payload: Partial<Record<string, unknown>>) {
    const { data } = await api.post("/user/addresses", payload);
    return data;
  },
  async deleteAddress(id: number) {
    const { data } = await api.delete(`/user/addresses/${id}`);
    return data;
  },
  async notifications() {
    const { data } = await api.get("/user/notifications");
    return data;
  },
};

export const contactService = {
  async send(payload: { name: string; email: string; subject: string; message: string }) {
    const { data } = await api.post("/contact", payload);
    return data;
  },
};

export const newsletterService = {
  async subscribe(email: string) {
    const { data } = await api.post("/newsletter", { email });
    return data;
  },
};

export const reviewService = {
  async create(payload: { product_id: number; rating: number; title?: string; comment?: string }) {
    const { data } = await api.post("/reviews", payload);
    return data;
  },
};

export const uploadService = {
  async upload(file: File, folder = "products") {
    const form = new FormData();
    form.append("file", file);
    form.append("folder", folder);
    const { data } = await api.post("/upload", form);
    return data;
  },
};

export const adminService = {
  async dashboard() {
    const { data } = await api.get("/admin/dashboard");
    return data;
  },
  async products() {
    const { data } = await api.get("/admin/products");
    return data;
  },
  async createProduct(payload: Record<string, unknown>) {
    const { data } = await api.post("/admin/products", payload);
    return data;
  },
  async updateProduct(id: number, payload: Record<string, unknown>) {
    const { data } = await api.put(`/admin/products/${id}`, payload);
    return data;
  },
  async deleteProduct(id: number) {
    const { data } = await api.delete(`/admin/products/${id}`);
    return data;
  },
  async orders(status?: string) {
    const { data } = await api.get("/admin/orders", { params: status ? { status } : {} });
    return data;
  },
  async updateOrderStatus(id: number, status: string) {
    const { data } = await api.put(`/admin/orders/${id}`, { status });
    return data;
  },
  async users() {
    const { data } = await api.get("/admin/users");
    return data;
  },
  async updateUserStatus(id: number, status: string) {
    const { data } = await api.put(`/admin/users/${id}`, { status });
    return data;
  },
  async coupons() {
    const { data } = await api.get("/admin/coupons");
    return data;
  },
  async createCoupon(payload: Partial<Record<string, unknown>>) {
    const { data } = await api.post("/admin/coupons", payload);
    return data;
  },
  async deleteCoupon(id: number) {
    const { data } = await api.delete(`/admin/coupons/${id}`);
    return data;
  },
  async messages() {
    const { data } = await api.get("/admin/messages");
    return data;
  },
  async settings() {
    const { data } = await api.get("/admin/settings");
    return data;
  },
  async updateSettings(payload: Record<string, string>) {
    const { data } = await api.put("/admin/settings", payload);
    return data;
  },
};
