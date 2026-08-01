-- ============================================================
-- Loomify — Repair double-encoded product image URLs
-- ------------------------------------------------------------
-- Root cause:
--   ProductController::update() passed `thumbnail` through
--   Validator::sanitize() (htmlspecialchars), which converted
--   `&` → `&amp;`. Every subsequent edit re-encoded the value,
--   producing `&amp;amp;` and breaking image rendering.
--
-- This migration normalizes thumbnails and product_images back to
-- clean, browser-loadable URLs. Run it once on your database.
-- ============================================================

USE loomify_db;

-- Products: thumbnail (repeat passes to collapse multi-encoded entities)
UPDATE products
SET thumbnail = REPLACE(thumbnail, '&amp;amp;', '&');
UPDATE products
SET thumbnail = REPLACE(thumbnail, '&amp;', '&');

-- Product gallery images
UPDATE product_images
SET image_path = REPLACE(image_path, '&amp;amp;', '&');
UPDATE product_images
SET image_path = REPLACE(image_path, '&amp;', '&');

-- ============================================================
-- Verify with:
--   SELECT id, name, thumbnail FROM products
--   WHERE thumbnail LIKE '%&amp;%' OR thumbnail LIKE '%&amp;amp;%';
-- ============================================================

