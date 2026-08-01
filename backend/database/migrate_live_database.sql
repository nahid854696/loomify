-- Loomify live database migration for installations using the original schema.
-- Run this once in phpMyAdmin before using the live React admin CRUD.

USE loomify_db;

ALTER TABLE products
  ADD COLUMN brand VARCHAR(120) DEFAULT NULL AFTER sku,
  ADD COLUMN image VARCHAR(255) DEFAULT NULL AFTER discount_price;

UPDATE products p
LEFT JOIN brands b ON b.id = p.brand_id
SET p.brand = COALESCE(NULLIF(p.brand, ''), b.name),
    p.image = COALESCE(NULLIF(p.image, ''), p.thumbnail)
WHERE p.brand IS NULL OR p.image IS NULL;

ALTER TABLE orders
  MODIFY payment_method ENUM('cod','bkash','nagad') NOT NULL DEFAULT 'cod',
  ADD COLUMN payment_reference VARCHAR(100) DEFAULT NULL;

UPDATE orders SET payment_method = 'bkash' WHERE payment_method = 'online';

CREATE TABLE blog_posts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  excerpt TEXT NOT NULL,
  image VARCHAR(255) NOT NULL,
  author VARCHAR(100) NOT NULL,
  published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('draft','published') NOT NULL DEFAULT 'published',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE testimonials (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(120) NOT NULL,
  text TEXT NOT NULL,
  rating TINYINT NOT NULL DEFAULT 5,
  sort_order INT NOT NULL DEFAULT 0,
  status ENUM('active','hidden') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE instagram_gallery (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  image_url VARCHAR(255) NOT NULL,
  link_url VARCHAR(255) DEFAULT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status ENUM('active','hidden') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
