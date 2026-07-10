/**
 * Loomify TypeScript type definitions.
 * Actual data is fetched from the PHP MySQL backend via Axios.
 */

export type User = {
  id: number;
  full_name: string;
  username: string;
  email: string;
  phone?: string;
  avatar?: string | null;
  role: "customer" | "admin";
  is_verified: number | boolean;
  status: string;
  created_at?: string;
};

export type Product = {
  id: number;
  name: string;
  slug: string;
  sku: string;
  brand_id?: number;
  category_id: number;
  description: string;
  specifications?: string;
  features?: string;
  price: number;
  discount_price: number | null;
  thumbnail: string;
  sizes: string[];
  colors: string[];
  stock: number;
  rating: number;
  review_count: number;
  is_featured: boolean;
  is_trending: boolean;
  is_new: boolean;
  is_flash_sale: boolean;
  status: string;
  sold_count?: number;
  category_name?: string;
  category_slug?: string;
  brand_name?: string;
  final_price?: number;
  discount_percent?: number;
  images?: { id: number; image_path: string; sort_order: number }[];
  reviews?: Review[];
  related?: Product[];
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  status: string;
  product_count?: number;
};

export type Brand = {
  id: number;
  name: string;
  slug: string;
  logo?: string;
  status: string;
};

export type Review = {
  id: number;
  product_id: number;
  user_id: number;
  rating: number;
  title?: string;
  comment?: string;
  full_name?: string;
  avatar?: string;
  created_at?: string;
};

export type CartItem = {
  id: number;
  product_id: number;
  quantity: number;
  size?: string | null;
  color?: string | null;
  name: string;
  slug: string;
  thumbnail: string;
  price: number;
  discount_price: number | null;
  stock: number;
  unit_price: number;
  line_total: number;
};

export type Order = {
  id: number;
  order_number: string;
  user_id: number;
  status: string;
  payment_method: string;
  payment_status: string;
  payment_reference?: string | null;
  subtotal: number;
  discount: number;
  shipping_cost: number;
  tax: number;
  grand_total: number;
  coupon_code?: string | null;
  billing_name: string;
  billing_email: string;
  billing_phone: string;
  shipping_address: string;
  notes?: string;
  created_at: string;
  items?: OrderItem[];
  customer_name?: string;
};

export type OrderItem = {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  product_image?: string;
  size?: string;
  color?: string;
  price: number;
  quantity: number;
  total: number;
};

export type Coupon = {
  id: number;
  code: string;
  type: "fixed" | "percentage";
  value: number;
  min_order: number;
  max_uses?: number | null;
  used_count: number;
  expires_at?: string | null;
  status: string;
};

export type Address = {
  id: number;
  user_id: number;
  label: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: number | boolean;
};

export type Notification = {
  id: number;
  user_id?: number | null;
  title: string;
  message: string;
  type: string;
  is_read: number | boolean;
  created_at: string;
};
