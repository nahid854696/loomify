-- Loomify payment migration for existing databases
-- Updates the old generic online gateway into bKash and Nagad options.

USE loomify_db;

ALTER TABLE orders
  MODIFY payment_method ENUM('cod','bkash','nagad') NOT NULL DEFAULT 'cod',
  ADD COLUMN payment_reference VARCHAR(100) DEFAULT NULL;

UPDATE orders
SET payment_method = 'bkash'
WHERE payment_method = 'online';
