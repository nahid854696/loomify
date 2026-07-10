-- ============================================================
-- Loomify Fashion E-Commerce Database
-- MySQL 8.0+ | University Final Year Project
-- ============================================================

CREATE DATABASE IF NOT EXISTS loomify_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE loomify_db;

-- ------------------------------------------------------------
-- Users
-- ------------------------------------------------------------
CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  username VARCHAR(80) NOT NULL UNIQUE,
  email VARCHAR(180) NOT NULL UNIQUE,
  phone VARCHAR(30) DEFAULT NULL,
  password VARCHAR(255) NOT NULL,
  avatar VARCHAR(255) DEFAULT NULL,
  role ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  verification_token VARCHAR(100) DEFAULT NULL,
  otp_code VARCHAR(10) DEFAULT NULL,
  otp_expires_at DATETIME DEFAULT NULL,
  reset_token VARCHAR(100) DEFAULT NULL,
  reset_expires_at DATETIME DEFAULT NULL,
  remember_token VARCHAR(100) DEFAULT NULL,
  status ENUM('active','blocked') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Addresses
-- ------------------------------------------------------------
CREATE TABLE addresses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  label VARCHAR(50) DEFAULT 'Home',
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  address_line1 VARCHAR(255) NOT NULL,
  address_line2 VARCHAR(255) DEFAULT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Categories
-- ------------------------------------------------------------
CREATE TABLE categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  description TEXT,
  image VARCHAR(255) DEFAULT NULL,
  parent_id INT UNSIGNED DEFAULT NULL,
  status ENUM('active','hidden') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Brands
-- ------------------------------------------------------------
CREATE TABLE brands (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  logo VARCHAR(255) DEFAULT NULL,
  status ENUM('active','hidden') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Products
-- ------------------------------------------------------------
CREATE TABLE products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  sku VARCHAR(80) NOT NULL UNIQUE,
  brand_id INT UNSIGNED DEFAULT NULL,
  category_id INT UNSIGNED NOT NULL,
  description TEXT,
  specifications TEXT,
  features TEXT,
  price DECIMAL(12,2) NOT NULL,
  discount_price DECIMAL(12,2) DEFAULT NULL,
  thumbnail VARCHAR(255) DEFAULT NULL,
  sizes JSON DEFAULT NULL,
  colors JSON DEFAULT NULL,
  stock INT NOT NULL DEFAULT 0,
  rating DECIMAL(3,2) NOT NULL DEFAULT 0,
  review_count INT NOT NULL DEFAULT 0,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_trending TINYINT(1) NOT NULL DEFAULT 0,
  is_new TINYINT(1) NOT NULL DEFAULT 0,
  is_flash_sale TINYINT(1) NOT NULL DEFAULT 0,
  flash_sale_ends_at DATETIME DEFAULT NULL,
  status ENUM('active','hidden') NOT NULL DEFAULT 'active',
  views INT NOT NULL DEFAULT 0,
  sold_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE product_images (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Cart & Wishlist
-- ------------------------------------------------------------
CREATE TABLE cart_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  size VARCHAR(20) DEFAULT NULL,
  color VARCHAR(40) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_cart (user_id, product_id, size, color),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE wishlist (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_wish (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Coupons
-- ------------------------------------------------------------
CREATE TABLE coupons (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  type ENUM('fixed','percentage') NOT NULL,
  value DECIMAL(12,2) NOT NULL,
  min_order DECIMAL(12,2) DEFAULT 0,
  max_uses INT DEFAULT NULL,
  used_count INT NOT NULL DEFAULT 0,
  expires_at DATETIME DEFAULT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Orders
-- ------------------------------------------------------------
CREATE TABLE orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  user_id INT UNSIGNED NOT NULL,
  status ENUM('pending','processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
  payment_method ENUM('cod','bkash','nagad') NOT NULL DEFAULT 'cod',
  payment_status ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  payment_reference VARCHAR(100) DEFAULT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  discount DECIMAL(12,2) NOT NULL DEFAULT 0,
  shipping_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
  tax DECIMAL(12,2) NOT NULL DEFAULT 0,
  grand_total DECIMAL(12,2) NOT NULL,
  coupon_code VARCHAR(50) DEFAULT NULL,
  billing_name VARCHAR(150) NOT NULL,
  billing_email VARCHAR(180) NOT NULL,
  billing_phone VARCHAR(30) NOT NULL,
  shipping_address TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE order_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  product_image VARCHAR(255) DEFAULT NULL,
  size VARCHAR(20) DEFAULT NULL,
  color VARCHAR(40) DEFAULT NULL,
  price DECIMAL(12,2) NOT NULL,
  quantity INT NOT NULL,
  total DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Reviews
-- ------------------------------------------------------------
CREATE TABLE reviews (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  order_id INT UNSIGNED DEFAULT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title VARCHAR(150) DEFAULT NULL,
  comment TEXT,
  images JSON DEFAULT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Contact, Newsletter, Notifications, Settings, Logs
-- ------------------------------------------------------------
CREATE TABLE contact_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(180) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('new','read','replied') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE newsletter (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(180) NOT NULL UNIQUE,
  status ENUM('active','unsubscribed') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED DEFAULT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'info',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE settings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE activity_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  admin_id INT UNSIGNED DEFAULT NULL,
  action VARCHAR(150) NOT NULL,
  details TEXT,
  ip_address VARCHAR(45) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE recently_viewed (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_view (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- SEED DATA
-- Password for all demo accounts: password
-- Hash: bcrypt for "password"
-- ============================================================

INSERT INTO users (full_name, username, email, phone, password, role, is_verified, status) VALUES
('Loomify Admin', 'admin', 'admin@loomify.com', '+92-300-0000001', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 1, 'active'),
('Ayesha Khan', 'ayesha', 'customer@loomify.com', '+92-300-1234567', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', 1, 'active'),
('Hassan Ali', 'hassan', 'hassan@example.com', '+92-321-7654321', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', 1, 'active'),
('Sara Ahmed', 'sara', 'sara@example.com', '+92-333-1112233', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', 0, 'active');

INSERT INTO categories (name, slug, description, image, status) VALUES
('Men', 'men', 'Premium menswear collection', 'men.jpg', 'active'),
('Women', 'women', 'Elegant womens fashion', 'women.jpg', 'active'),
('Kids', 'kids', 'Stylish kids apparel', 'kids.jpg', 'active'),
('Shoes', 'shoes', 'Footwear for every occasion', 'shoes.jpg', 'active'),
('Bags', 'bags', 'Luxury bags & handbags', 'bags.jpg', 'active'),
('Watches', 'watches', 'Timeless watch collection', 'watches.jpg', 'active'),
('Accessories', 'accessories', 'Fashion accessories', 'accessories.jpg', 'active'),
('Beauty', 'beauty', 'Beauty & personal care', 'beauty.jpg', 'active'),
('Sportswear', 'sportswear', 'Active & sports fashion', 'sportswear.jpg', 'active');

INSERT INTO brands (name, slug, logo, status) VALUES
('Velvetora', 'velvetora', 'velvetora.png', 'active'),
('Noir Atelier', 'noir-atelier', 'noir.png', 'active'),
('Lumen Wear', 'lumen-wear', 'lumen.png', 'active'),
('Aether', 'aether', 'aether.png', 'active'),
('Maison Silk', 'maison-silk', 'maison.png', 'active'),
('Urban Loom', 'urban-loom', 'urban.png', 'active');

INSERT INTO products (name, slug, sku, brand_id, category_id, description, specifications, features, price, discount_price, thumbnail, sizes, colors, stock, rating, review_count, is_featured, is_trending, is_new, is_flash_sale, status, sold_count) VALUES
('Silk Cascade Evening Dress', 'silk-cascade-evening-dress', 'LM-WD-001', 5, 2, 'A flowing silk evening dress with cascade draping, designed for gala nights and premium occasions. Lightweight, breathable, and impeccably tailored.', 'Material: 100% Mulberry Silk|Care: Dry Clean Only|Fit: Regular|Length: Floor', 'Cascade silhouette|Hidden zipper|Lined bodice|Adjustable straps', 249.00, 199.00, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800', '["XS","S","M","L"]', '["Champagne","Black","Emerald"]', 42, 4.8, 24, 1, 1, 1, 1, 'active', 86),
('Midnight Tailored Blazer', 'midnight-tailored-blazer', 'LM-MB-002', 2, 1, 'Sharp midnight navy blazer with structured shoulders and a modern slim fit. Perfect for boardrooms and evening events.', 'Material: Wool Blend|Lining: Viscose|Fit: Slim|Buttons: Dual', 'Notch lapel|Functional cuffs|Interior pockets|Half canvas', 189.00, 159.00, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800', '["S","M","L","XL"]', '["Navy","Charcoal","Black"]', 55, 4.7, 31, 1, 1, 0, 0, 'active', 120),
('Lumen Linen Summer Shirt', 'lumen-linen-summer-shirt', 'LM-MS-003', 3, 1, 'Breathable pure linen shirt with a relaxed collar and clean minimal stitching for warm-weather elegance.', 'Material: Pure Linen|Fit: Relaxed|Collar: Camp', 'Breathable weave|Mother-of-pearl buttons|Side vents', 79.00, 59.00, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800', '["S","M","L","XL","XXL"]', '["White","Sand","Sky Blue"]', 90, 4.5, 18, 1, 0, 1, 0, 'active', 64),
('Aether Running Sneakers', 'aether-running-sneakers', 'LM-SH-004', 4, 4, 'Performance sneakers engineered with responsive cushioning and a breathable knit upper for all-day comfort.', 'Upper: Knit Mesh|Sole: EVA + Rubber|Drop: 8mm', 'CloudFoam midsole|Reflective accents|Removable insole', 129.00, 99.00, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800', '["40","41","42","43","44","45"]', '["Black/Red","White/Blue","Grey"]', 75, 4.6, 45, 1, 1, 1, 1, 'active', 210),
('Maison Leather Tote', 'maison-leather-tote', 'LM-BG-005', 5, 5, 'Handcrafted full-grain leather tote with spacious compartments and gold-tone hardware.', 'Material: Full-grain Leather|Lining: Suede|Hardware: Gold', 'Laptop sleeve|Magnetic closure|Detachable pouch', 219.00, NULL, 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800', '["One Size"]', '["Cognac","Black","Ivory"]', 30, 4.9, 12, 1, 0, 1, 0, 'active', 48),
('Noir Chronograph Watch', 'noir-chronograph-watch', 'LM-WT-006', 2, 6, 'Minimal chronograph with sapphire crystal and genuine leather strap. Swiss-inspired movement.', 'Case: 42mm Stainless Steel|Crystal: Sapphire|Water: 50m', 'Chronograph|Date window|Luminous hands', 299.00, 249.00, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800', '["One Size"]', '["Black","Brown","Silver"]', 40, 4.8, 27, 1, 1, 0, 0, 'active', 95),
('Velvetora Cashmere Scarf', 'velvetora-cashmere-scarf', 'LM-AC-007', 1, 7, 'Ultra-soft cashmere scarf with subtle fringe detailing. A winter essential.', 'Material: 100% Cashmere|Dimensions: 70x200cm', 'Hand finished|Fringe edges|Gift ready', 89.00, 69.00, 'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?w=800', '["One Size"]', '["Camel","Grey","Burgundy"]', 60, 4.4, 9, 0, 1, 0, 1, 'active', 73),
('Urban Kids Hoodie', 'urban-kids-hoodie', 'LM-KD-008', 6, 3, 'Soft fleece hoodie with playful graphics and durable construction for active kids.', 'Material: Cotton Fleece|Fit: Regular', 'Kangaroo pocket|Ribbed cuffs|Machine washable', 45.00, 35.00, 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?w=800', '["4Y","6Y","8Y","10Y","12Y"]', '["Navy","Olive","Pink"]', 100, 4.3, 15, 0, 0, 1, 0, 'active', 140),
('Lumen Performance Leggings', 'lumen-performance-leggings', 'LM-SW-009', 3, 9, 'High-waist compression leggings with four-way stretch and moisture-wicking fabric.', 'Material: Nylon/Spandex|Inseam: 26"', 'Squat proof|Hidden pocket|Flatlock seams', 68.00, 54.00, 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800', '["XS","S","M","L"]', '["Black","Burgundy","Forest"]', 80, 4.7, 38, 1, 1, 0, 1, 'active', 188),
('Velvetora Rose Serum', 'velvetora-rose-serum', 'LM-BY-010', 1, 8, 'Hydrating rose facial serum infused with vitamin C and hyaluronic acid for radiant skin.', 'Volume: 30ml|Skin type: All|Fragrance: Light rose', 'Vegan|Cruelty free|Glass bottle', 52.00, 42.00, 'https://images.unsplash.com/photo-1620916564004-7a22670e4675?w=800', '["30ml"]', '["Rose"]', 120, 4.6, 52, 0, 1, 1, 0, 'active', 260),
('Aether Crossbody Mini', 'aether-crossbody-mini', 'LM-BG-011', 4, 5, 'Compact crossbody bag with adjustable strap and secure zip compartments.', 'Material: Vegan Leather|Strap: Adjustable', 'RFID pocket|Gold zippers|Detachable strap', 95.00, 75.00, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800', '["One Size"]', '["Black","Blush","Olive"]', 48, 4.5, 14, 0, 0, 1, 0, 'active', 67),
('Maison Pleated Midi Skirt', 'maison-pleated-midi-skirt', 'LM-WS-012', 5, 2, 'Elegant accordion-pleated midi skirt that moves beautifully with every step.', 'Material: Polyester Crepe|Length: Midi|Waist: Elastic', 'Fully lined|Side zip|Wrinkle resistant', 110.00, 88.00, 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=800', '["XS","S","M","L"]', '["Ivory","Black","Dusty Rose"]', 50, 4.7, 21, 1, 0, 1, 0, 'active', 91);

INSERT INTO product_images (product_id, image_path, sort_order) VALUES
(1, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800', 0),
(1, 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=800', 1),
(2, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800', 0),
(2, 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800', 1),
(3, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800', 0),
(4, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800', 0),
(4, 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800', 1),
(5, 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800', 0),
(6, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800', 0),
(7, 'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?w=800', 0),
(8, 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?w=800', 0),
(9, 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800', 0),
(10, 'https://images.unsplash.com/photo-1620916564004-7a22670e4675?w=800', 0),
(11, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800', 0),
(12, 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=800', 0);

INSERT INTO coupons (code, type, value, min_order, max_uses, expires_at, status) VALUES
('WELCOME10', 'percentage', 10, 50, 500, DATE_ADD(NOW(), INTERVAL 90 DAY), 'active'),
('LOOMIFY50', 'fixed', 50, 200, 100, DATE_ADD(NOW(), INTERVAL 60 DAY), 'active'),
('FLASH20', 'percentage', 20, 100, 200, DATE_ADD(NOW(), INTERVAL 30 DAY), 'active');

INSERT INTO settings (setting_key, setting_value) VALUES
('site_name', 'Loomify'),
('tagline', 'Where Style Comes to Life.'),
('currency', 'BDT'),
('tax_rate', '8'),
('shipping_flat', '1440'),
('free_shipping_min', '18000'),
('support_email', 'support@loomify.com'),
('support_phone', '+1 (800) 555-LOOM'),
('address', '120 Fashion Avenue, New York, NY 10001');

INSERT INTO newsletter (email) VALUES
('style@example.com'),
('fashion@example.com');

INSERT INTO reviews (product_id, user_id, rating, title, comment, status) VALUES
(1, 2, 5, 'Absolutely stunning', 'The silk quality is unreal. Received so many compliments at the gala.', 'approved'),
(2, 3, 5, 'Perfect fit', 'Tailoring is sharp and fabric feels premium. Will buy another color.', 'approved'),
(4, 2, 4, 'Great sneakers', 'Very comfortable for long walks. Stylish enough for casual days.', 'approved'),
(6, 3, 5, 'Luxury on the wrist', 'Looks way more expensive than it is. Packaging was beautiful.', 'approved');

INSERT INTO notifications (user_id, title, message, type) VALUES
(2, 'Welcome to Loomify', 'Your account is ready. Explore our latest collection!', 'info'),
(2, 'Order Update', 'Your recent order is being processed.', 'order'),
(NULL, 'Flash Sale Live', 'Up to 30% off selected items this weekend.', 'promo');

-- ============================================================
-- BDT CURRENCY CONVERSION
-- Original catalog samples were authored in USD. Loomify stores
-- all imported commerce values in Bangladeshi Taka (1 USD = BDT 120).
-- ============================================================
UPDATE products
SET price = price * 120,
    discount_price = CASE
      WHEN discount_price IS NULL THEN NULL
      ELSE discount_price * 120
    END;

UPDATE coupons
SET min_order = min_order * 120,
    value = CASE
      WHEN type = 'fixed' THEN value * 120
      ELSE value
    END;
