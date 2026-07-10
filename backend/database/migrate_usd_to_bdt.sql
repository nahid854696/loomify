-- Loomify one-time USD to BDT migration
-- Conversion rate selected for this project: 1 USD = BDT 120
-- Safe to run more than once: conversion only occurs while currency = USD.

USE loomify_db;
START TRANSACTION;

SET @current_currency = (
  SELECT setting_value
  FROM settings
  WHERE setting_key = 'currency'
  LIMIT 1
);

UPDATE products
SET price = price * 120,
    discount_price = CASE
      WHEN discount_price IS NULL THEN NULL
      ELSE discount_price * 120
    END
WHERE @current_currency = 'USD';

UPDATE coupons
SET min_order = min_order * 120,
    value = CASE
      WHEN type = 'fixed' THEN value * 120
      ELSE value
    END
WHERE @current_currency = 'USD';

UPDATE settings
SET setting_value = 'BDT'
WHERE setting_key = 'currency';

UPDATE settings
SET setting_value = '1440'
WHERE setting_key = 'shipping_flat';

UPDATE settings
SET setting_value = '18000'
WHERE setting_key = 'free_shipping_min';

COMMIT;
