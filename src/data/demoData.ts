/**
 * Demo seed data — mirrors MySQL seed so the UI works without XAMPP.
 * When the PHP API is available, services prefer live responses.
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
  brand_slug?: string;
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

const enhance = (p: Product): Product => {
  const final = p.discount_price ?? p.price;
  return {
    ...p,
    final_price: final,
    discount_percent: p.discount_price
      ? Math.round(((p.price - p.discount_price) / p.price) * 100)
      : 0,
  };
};

export const categories: Category[] = [
  { id: 1, name: "Men", slug: "men", description: "Premium menswear collection", status: "active", product_count: 2 },
  { id: 2, name: "Women", slug: "women", description: "Elegant womens fashion", status: "active", product_count: 3 },
  { id: 3, name: "Kids", slug: "kids", description: "Stylish kids apparel", status: "active", product_count: 1 },
  { id: 4, name: "Shoes", slug: "shoes", description: "Footwear for every occasion", status: "active", product_count: 1 },
  { id: 5, name: "Bags", slug: "bags", description: "Luxury bags & handbags", status: "active", product_count: 2 },
  { id: 6, name: "Watches", slug: "watches", description: "Timeless watch collection", status: "active", product_count: 1 },
  { id: 7, name: "Accessories", slug: "accessories", description: "Fashion accessories", status: "active", product_count: 1 },
  { id: 8, name: "Beauty", slug: "beauty", description: "Beauty & personal care", status: "active", product_count: 1 },
  { id: 9, name: "Sportswear", slug: "sportswear", description: "Active & sports fashion", status: "active", product_count: 1 },
];

export const brands: Brand[] = [
  { id: 1, name: "Velvetora", slug: "velvetora", status: "active" },
  { id: 2, name: "Noir Atelier", slug: "noir-atelier", status: "active" },
  { id: 3, name: "Lumen Wear", slug: "lumen-wear", status: "active" },
  { id: 4, name: "Aether", slug: "aether", status: "active" },
  { id: 5, name: "Maison Silk", slug: "maison-silk", status: "active" },
  { id: 6, name: "Urban Loom", slug: "urban-loom", status: "active" },
];

const rawProducts: Product[] = [
  {
    id: 1, name: "Silk Cascade Evening Dress", slug: "silk-cascade-evening-dress", sku: "LM-WD-001",
    brand_id: 5, category_id: 2,
    description: "A flowing silk evening dress with cascade draping, designed for gala nights and premium occasions. Lightweight, breathable, and impeccably tailored.",
    specifications: "Material: 100% Mulberry Silk|Care: Dry Clean Only|Fit: Regular|Length: Floor",
    features: "Cascade silhouette|Hidden zipper|Lined bodice|Adjustable straps",
    price: 249, discount_price: 199,
    thumbnail: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800",
    sizes: ["XS", "S", "M", "L"], colors: ["Champagne", "Black", "Emerald"],
    stock: 42, rating: 4.8, review_count: 24, is_featured: true, is_trending: true, is_new: true, is_flash_sale: true,
    status: "active", sold_count: 86, category_name: "Women", category_slug: "women", brand_name: "Maison Silk",
  },
  {
    id: 2, name: "Midnight Tailored Blazer", slug: "midnight-tailored-blazer", sku: "LM-MB-002",
    brand_id: 2, category_id: 1,
    description: "Sharp midnight navy blazer with structured shoulders and a modern slim fit. Perfect for boardrooms and evening events.",
    specifications: "Material: Wool Blend|Lining: Viscose|Fit: Slim|Buttons: Dual",
    features: "Notch lapel|Functional cuffs|Interior pockets|Half canvas",
    price: 189, discount_price: 159,
    thumbnail: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800",
    sizes: ["S", "M", "L", "XL"], colors: ["Navy", "Charcoal", "Black"],
    stock: 55, rating: 4.7, review_count: 31, is_featured: true, is_trending: true, is_new: false, is_flash_sale: false,
    status: "active", sold_count: 120, category_name: "Men", category_slug: "men", brand_name: "Noir Atelier",
  },
  {
    id: 3, name: "Lumen Linen Summer Shirt", slug: "lumen-linen-summer-shirt", sku: "LM-MS-003",
    brand_id: 3, category_id: 1,
    description: "Breathable pure linen shirt with a relaxed collar and clean minimal stitching for warm-weather elegance.",
    specifications: "Material: Pure Linen|Fit: Relaxed|Collar: Camp",
    features: "Breathable weave|Mother-of-pearl buttons|Side vents",
    price: 79, discount_price: 59,
    thumbnail: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800",
    sizes: ["S", "M", "L", "XL", "XXL"], colors: ["White", "Sand", "Sky Blue"],
    stock: 90, rating: 4.5, review_count: 18, is_featured: true, is_trending: false, is_new: true, is_flash_sale: false,
    status: "active", sold_count: 64, category_name: "Men", category_slug: "men", brand_name: "Lumen Wear",
  },
  {
    id: 4, name: "Aether Running Sneakers", slug: "aether-running-sneakers", sku: "LM-SH-004",
    brand_id: 4, category_id: 4,
    description: "Performance sneakers engineered with responsive cushioning and a breathable knit upper for all-day comfort.",
    specifications: "Upper: Knit Mesh|Sole: EVA + Rubber|Drop: 8mm",
    features: "CloudFoam midsole|Reflective accents|Removable insole",
    price: 129, discount_price: 99,
    thumbnail: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
    sizes: ["40", "41", "42", "43", "44", "45"], colors: ["Black/Red", "White/Blue", "Grey"],
    stock: 75, rating: 4.6, review_count: 45, is_featured: true, is_trending: true, is_new: true, is_flash_sale: true,
    status: "active", sold_count: 210, category_name: "Shoes", category_slug: "shoes", brand_name: "Aether",
  },
  {
    id: 5, name: "Maison Leather Tote", slug: "maison-leather-tote", sku: "LM-BG-005",
    brand_id: 5, category_id: 5,
    description: "Handcrafted full-grain leather tote with spacious compartments and gold-tone hardware.",
    specifications: "Material: Full-grain Leather|Lining: Suede|Hardware: Gold",
    features: "Laptop sleeve|Magnetic closure|Detachable pouch",
    price: 219, discount_price: null,
    thumbnail: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800",
    sizes: ["One Size"], colors: ["Cognac", "Black", "Ivory"],
    stock: 30, rating: 4.9, review_count: 12, is_featured: true, is_trending: false, is_new: true, is_flash_sale: false,
    status: "active", sold_count: 48, category_name: "Bags", category_slug: "bags", brand_name: "Maison Silk",
  },
  {
    id: 6, name: "Noir Chronograph Watch", slug: "noir-chronograph-watch", sku: "LM-WT-006",
    brand_id: 2, category_id: 6,
    description: "Minimal chronograph with sapphire crystal and genuine leather strap. Swiss-inspired movement.",
    specifications: "Case: 42mm Stainless Steel|Crystal: Sapphire|Water: 50m",
    features: "Chronograph|Date window|Luminous hands",
    price: 299, discount_price: 249,
    thumbnail: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800",
    sizes: ["One Size"], colors: ["Black", "Brown", "Silver"],
    stock: 40, rating: 4.8, review_count: 27, is_featured: true, is_trending: true, is_new: false, is_flash_sale: false,
    status: "active", sold_count: 95, category_name: "Watches", category_slug: "watches", brand_name: "Noir Atelier",
  },
  {
    id: 7, name: "Velvetora Cashmere Scarf", slug: "velvetora-cashmere-scarf", sku: "LM-AC-007",
    brand_id: 1, category_id: 7,
    description: "Ultra-soft cashmere scarf with subtle fringe detailing. A winter essential.",
    specifications: "Material: 100% Cashmere|Dimensions: 70x200cm",
    features: "Hand finished|Fringe edges|Gift ready",
    price: 89, discount_price: 69,
    thumbnail: "https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?w=800",
    sizes: ["One Size"], colors: ["Camel", "Grey", "Burgundy"],
    stock: 60, rating: 4.4, review_count: 9, is_featured: false, is_trending: true, is_new: false, is_flash_sale: true,
    status: "active", sold_count: 73, category_name: "Accessories", category_slug: "accessories", brand_name: "Velvetora",
  },
  {
    id: 8, name: "Urban Kids Hoodie", slug: "urban-kids-hoodie", sku: "LM-KD-008",
    brand_id: 6, category_id: 3,
    description: "Soft fleece hoodie with playful graphics and durable construction for active kids.",
    specifications: "Material: Cotton Fleece|Fit: Regular",
    features: "Kangaroo pocket|Ribbed cuffs|Machine washable",
    price: 45, discount_price: 35,
    thumbnail: "https://images.unsplash.com/photo-1503919545889-aef636e10ad4?w=800",
    sizes: ["4Y", "6Y", "8Y", "10Y", "12Y"], colors: ["Navy", "Olive", "Pink"],
    stock: 100, rating: 4.3, review_count: 15, is_featured: false, is_trending: false, is_new: true, is_flash_sale: false,
    status: "active", sold_count: 140, category_name: "Kids", category_slug: "kids", brand_name: "Urban Loom",
  },
  {
    id: 9, name: "Lumen Performance Leggings", slug: "lumen-performance-leggings", sku: "LM-SW-009",
    brand_id: 3, category_id: 9,
    description: "High-waist compression leggings with four-way stretch and moisture-wicking fabric.",
    specifications: "Material: Nylon/Spandex|Inseam: 26\"",
    features: "Squat proof|Hidden pocket|Flatlock seams",
    price: 68, discount_price: 54,
    thumbnail: "https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800",
    sizes: ["XS", "S", "M", "L"], colors: ["Black", "Burgundy", "Forest"],
    stock: 80, rating: 4.7, review_count: 38, is_featured: true, is_trending: true, is_new: false, is_flash_sale: true,
    status: "active", sold_count: 188, category_name: "Sportswear", category_slug: "sportswear", brand_name: "Lumen Wear",
  },
  {
    id: 10, name: "Velvetora Rose Serum", slug: "velvetora-rose-serum", sku: "LM-BY-010",
    brand_id: 1, category_id: 8,
    description: "Hydrating rose facial serum infused with vitamin C and hyaluronic acid for radiant skin.",
    specifications: "Volume: 30ml|Skin type: All|Fragrance: Light rose",
    features: "Vegan|Cruelty free|Glass bottle",
    price: 52, discount_price: 42,
    thumbnail: "https://images.unsplash.com/photo-1620916564004-7a22670e4675?w=800",
    sizes: ["30ml"], colors: ["Rose"],
    stock: 120, rating: 4.6, review_count: 52, is_featured: false, is_trending: true, is_new: true, is_flash_sale: false,
    status: "active", sold_count: 260, category_name: "Beauty", category_slug: "beauty", brand_name: "Velvetora",
  },
  {
    id: 11, name: "Aether Crossbody Mini", slug: "aether-crossbody-mini", sku: "LM-BG-011",
    brand_id: 4, category_id: 5,
    description: "Compact crossbody bag with adjustable strap and secure zip compartments.",
    specifications: "Material: Vegan Leather|Strap: Adjustable",
    features: "RFID pocket|Gold zippers|Detachable strap",
    price: 95, discount_price: 75,
    thumbnail: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800",
    sizes: ["One Size"], colors: ["Black", "Blush", "Olive"],
    stock: 48, rating: 4.5, review_count: 14, is_featured: false, is_trending: false, is_new: true, is_flash_sale: false,
    status: "active", sold_count: 67, category_name: "Bags", category_slug: "bags", brand_name: "Aether",
  },
  {
    id: 12, name: "Maison Pleated Midi Skirt", slug: "maison-pleated-midi-skirt", sku: "LM-WS-012",
    brand_id: 5, category_id: 2,
    description: "Elegant accordion-pleated midi skirt that moves beautifully with every step.",
    specifications: "Material: Polyester Crepe|Length: Midi|Waist: Elastic",
    features: "Fully lined|Side zip|Wrinkle resistant",
    price: 110, discount_price: 88,
    thumbnail: "https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=800",
    sizes: ["XS", "S", "M", "L"], colors: ["Ivory", "Black", "Dusty Rose"],
    stock: 50, rating: 4.7, review_count: 21, is_featured: true, is_trending: false, is_new: true, is_flash_sale: false,
    status: "active", sold_count: 91, category_name: "Women", category_slug: "women", brand_name: "Maison Silk",
  },
];

const USD_TO_BDT = 120;

export let products: Product[] = rawProducts.map((product) =>
  enhance({
    ...product,
    price: product.price * USD_TO_BDT,
    discount_price:
      product.discount_price === null ? null : product.discount_price * USD_TO_BDT,
  })
);

export const reviews: Review[] = [
  { id: 1, product_id: 1, user_id: 2, rating: 5, title: "Absolutely stunning", comment: "The silk quality is unreal. Received so many compliments at the gala.", full_name: "Ayesha Khan", created_at: "2025-11-12" },
  { id: 2, product_id: 2, user_id: 3, rating: 5, title: "Perfect fit", comment: "Tailoring is sharp and fabric feels premium. Will buy another color.", full_name: "Hassan Ali", created_at: "2025-10-28" },
  { id: 3, product_id: 4, user_id: 2, rating: 4, title: "Great sneakers", comment: "Very comfortable for long walks. Stylish enough for casual days.", full_name: "Ayesha Khan", created_at: "2025-12-02" },
  { id: 4, product_id: 6, user_id: 3, rating: 5, title: "Luxury on the wrist", comment: "Looks way more expensive than it is. Packaging was beautiful.", full_name: "Hassan Ali", created_at: "2025-09-15" },
];

export const coupons: Coupon[] = [
  { id: 1, code: "WELCOME10", type: "percentage", value: 10, min_order: 6000, max_uses: 500, used_count: 12, status: "active" },
  { id: 2, code: "LOOMIFY50", type: "fixed", value: 6000, min_order: 24000, max_uses: 100, used_count: 5, status: "active" },
  { id: 3, code: "FLASH20", type: "percentage", value: 20, min_order: 12000, max_uses: 200, used_count: 30, status: "active" },
];

export const demoUsers: User[] = [
  { id: 1, full_name: "Loomify Admin", username: "admin", email: "admin@loomify.com", phone: "+92-300-0000001", role: "admin", is_verified: 1, status: "active", created_at: "2025-01-01" },
  { id: 2, full_name: "Ayesha Khan", username: "ayesha", email: "customer@loomify.com", phone: "+92-300-1234567", role: "customer", is_verified: 1, status: "active", created_at: "2025-02-15" },
  { id: 3, full_name: "Hassan Ali", username: "hassan", email: "hassan@example.com", phone: "+92-321-7654321", role: "customer", is_verified: 1, status: "active", created_at: "2025-03-10" },
];

/** Demo password for all seed accounts (matches bcrypt hash in loomify.sql) */
export const DEMO_PASSWORD = "password";

export const blogPosts = [
  { id: 1, title: "Spring 2026 Color Forecast", excerpt: "Soft metallics and botanical greens define the season's most wearable palette.", image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800", date: "Mar 2, 2026", author: "Editorial" },
  { id: 2, title: "The Quiet Luxury Edit", excerpt: "Why understated craftsmanship is outshining logos this year.", image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800", date: "Feb 18, 2026", author: "Style Desk" },
  { id: 3, title: "How to Style Linen Year-Round", excerpt: "Layering tricks that keep linen relevant beyond summer.", image: "https://images.unsplash.com/photo-1558171813-4c088753af8f?w=800", date: "Jan 30, 2026", author: "Loom Lab" },
];

export const testimonials = [
  { id: 1, name: "Maya R.", role: "Stylist", text: "Loomify feels like a boutique that actually gets modern luxury. Packaging alone is worth the order.", rating: 5 },
  { id: 2, name: "Daniel K.", role: "Creative Director", text: "The Midnight Blazer has become my uniform. Fit is impeccable.", rating: 5 },
  { id: 3, name: "Priya S.", role: "Founder", text: "From checkout to delivery, everything felt premium. Already on my third order.", rating: 5 },
];

export const instagramImages = [
  "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400",
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400",
  "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=400",
  "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=400",
  "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=400",
  "https://images.unsplash.com/photo-1485462537746-965f33f7f6a7?w=400",
];

export function getProductBySlug(slug: string): Product | undefined {
  const p = products.find((x) => x.slug === slug || String(x.id) === slug);
  if (!p) return undefined;
  const productReviews = reviews.filter((r) => r.product_id === p.id);
  const related = products.filter((x) => x.category_id === p.category_id && x.id !== p.id).slice(0, 4);
  return {
    ...enhance(p),
    images: [
      { id: 1, image_path: p.thumbnail, sort_order: 0 },
      { id: 2, image_path: p.thumbnail, sort_order: 1 },
    ],
    reviews: productReviews,
    related,
  };
}

export function filterProducts(params: Record<string, string | undefined>) {
  let list = [...products].filter((p) => p.status === "active");
  if (params.category) {
    list = list.filter((p) => p.category_slug === params.category || String(p.category_id) === params.category);
  }
  if (params.brand) {
    list = list.filter((p) => p.brand_slug === params.brand || String(p.brand_id) === params.brand || p.brand_name?.toLowerCase().includes(params.brand!.toLowerCase()));
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    list = list.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }
  if (params.min_price) list = list.filter((p) => (p.final_price ?? p.price) >= Number(params.min_price));
  if (params.max_price) list = list.filter((p) => (p.final_price ?? p.price) <= Number(params.max_price));
  if (params.color) list = list.filter((p) => p.colors.some((c) => c.toLowerCase() === params.color!.toLowerCase()));
  if (params.size) list = list.filter((p) => p.sizes.includes(params.size!));
  if (params.featured) list = list.filter((p) => p.is_featured);
  if (params.trending) list = list.filter((p) => p.is_trending);
  if (params.new) list = list.filter((p) => p.is_new);
  if (params.flash) list = list.filter((p) => p.is_flash_sale);

  switch (params.sort) {
    case "price_asc": list.sort((a, b) => (a.final_price ?? a.price) - (b.final_price ?? b.price)); break;
    case "price_desc": list.sort((a, b) => (b.final_price ?? b.price) - (a.final_price ?? a.price)); break;
    case "popular": list.sort((a, b) => (b.sold_count ?? 0) - (a.sold_count ?? 0)); break;
    case "rating": list.sort((a, b) => b.rating - a.rating); break;
    default: break;
  }
  return list;
}

export function upsertProduct(data: Partial<Product> & { name: string; price: number; category_id: number; sku: string }) {
  if (data.id) {
    products = products.map((p) => (p.id === data.id ? enhance({ ...p, ...data } as Product) : p));
    return products.find((p) => p.id === data.id)!;
  }
  const id = Math.max(...products.map((p) => p.id), 0) + 1;
  const cat = categories.find((c) => c.id === data.category_id);
  const brand = brands.find((b) => b.id === data.brand_id);
  const product = enhance({
    id,
    slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    description: "",
    thumbnail: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800",
    sizes: ["S", "M", "L"],
    colors: ["Black"],
    stock: 0,
    rating: 0,
    review_count: 0,
    is_featured: false,
    is_trending: false,
    is_new: true,
    is_flash_sale: false,
    status: "active",
    sold_count: 0,
    discount_price: null,
    category_name: cat?.name,
    category_slug: cat?.slug,
    brand_name: brand?.name,
    ...data,
  } as Product);
  products = [product, ...products];
  return product;
}

export function deleteProduct(id: number) {
  products = products.filter((p) => p.id !== id);
}
