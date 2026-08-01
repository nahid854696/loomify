-- Loomify live product schema migration for an existing database.
-- Run once in phpMyAdmin after the original schema has been imported.

USE loomify_db;

ALTER TABLE products
  ADD COLUMN brand VARCHAR(120) DEFAULT NULL AFTER sku,
  ADD COLUMN image VARCHAR(255) DEFAULT NULL AFTER discount_price;

UPDATE products p
LEFT JOIN brands b ON b.id = p.brand_id
SET p.brand = COALESCE(NULLIF(p.brand, ''), b.name),
    p.image = COALESCE(NULLIF(p.image, ''), p.thumbnail)
WHERE p.brand IS NULL OR p.image IS NULL;
