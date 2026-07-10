<?php
/**
 * Cart & Wishlist Controllers
 */

class CartController
{
    public static function index(): void
    {
        $user = Auth::requireVerified();
        $db = Database::getInstance();
        $stmt = $db->prepare(
            'SELECT ci.*, p.name, p.slug, p.thumbnail, p.price, p.discount_price, p.stock, p.status
             FROM cart_items ci
             JOIN products p ON p.id = ci.product_id
             WHERE ci.user_id = ?
             ORDER BY ci.created_at DESC'
        );
        $stmt->execute([$user['id']]);
        $items = $stmt->fetchAll();

        $subtotal = 0;
        foreach ($items as &$item) {
            $unit = $item['discount_price'] !== null ? (float)$item['discount_price'] : (float)$item['price'];
            $item['unit_price'] = $unit;
            $item['line_total'] = $unit * (int)$item['quantity'];
            $subtotal += $item['line_total'];
        }

        $config = require __DIR__ . '/../config/app.php';
        $shipping = $subtotal >= $config['free_shipping_min'] ? 0 : $config['shipping_flat'];
        $tax = round($subtotal * ($config['tax_rate'] / 100), 2);

        Response::success([
            'items'    => $items,
            'summary'  => [
                'subtotal'      => round($subtotal, 2),
                'shipping'      => $shipping,
                'tax'           => $tax,
                'tax_rate'      => $config['tax_rate'],
                'discount'      => 0,
                'grand_total'   => round($subtotal + $shipping + $tax, 2),
                'item_count'    => array_sum(array_column($items, 'quantity')),
            ],
        ]);
    }

    public static function add(): void
    {
        $user = Auth::requireVerified();
        $data = getJsonInput();
        $productId = (int)($data['product_id'] ?? 0);
        $qty = max(1, (int)($data['quantity'] ?? 1));
        $size = $data['size'] ?? null;
        $color = $data['color'] ?? null;

        if (!$productId) {
            Response::error('Product required.', 422);
        }

        $db = Database::getInstance();
        $p = $db->prepare('SELECT * FROM products WHERE id = ? AND status = "active"');
        $p->execute([$productId]);
        $product = $p->fetch();
        if (!$product) {
            Response::notFound('Product not found.');
        }
        if ((int)$product['stock'] < $qty) {
            Response::error('Insufficient stock.', 400);
        }

        $stmt = $db->prepare(
            'INSERT INTO cart_items (user_id, product_id, quantity, size, color)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity), updated_at = NOW()'
        );
        $stmt->execute([$user['id'], $productId, $qty, $size, $color]);

        Response::success(null, 'Added to cart.', 201);
    }

    public static function update(string $id): void
    {
        $user = Auth::requireVerified();
        $data = getJsonInput();
        $qty = max(1, (int)($data['quantity'] ?? 1));

        $db = Database::getInstance();
        $stmt = $db->prepare('UPDATE cart_items SET quantity = ?, updated_at = NOW() WHERE id = ? AND user_id = ?');
        $stmt->execute([$qty, (int)$id, $user['id']]);
        if ($stmt->rowCount() === 0) {
            Response::notFound('Cart item not found.');
        }
        Response::success(null, 'Cart updated.');
    }

    public static function remove(string $id): void
    {
        $user = Auth::requireVerified();
        $db = Database::getInstance();
        $stmt = $db->prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?');
        $stmt->execute([(int)$id, $user['id']]);
        Response::success(null, 'Item removed.');
    }

    public static function clear(): void
    {
        $user = Auth::requireVerified();
        $db = Database::getInstance();
        $db->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$user['id']]);
        Response::success(null, 'Cart cleared.');
    }

    public static function applyCoupon(): void
    {
        $user = Auth::requireVerified();
        $data = getJsonInput();
        $code = strtoupper(trim($data['code'] ?? ''));
        $subtotal = (float)($data['subtotal'] ?? 0);

        if (!$code) {
            Response::error('Coupon code required.', 422);
        }

        $db = Database::getInstance();
        $stmt = $db->prepare(
            'SELECT * FROM coupons WHERE code = ? AND status = "active"
             AND (expires_at IS NULL OR expires_at > NOW())
             AND (max_uses IS NULL OR used_count < max_uses)
             LIMIT 1'
        );
        $stmt->execute([$code]);
        $coupon = $stmt->fetch();
        if (!$coupon) {
            Response::error('Invalid or expired coupon.', 400);
        }
        if ($subtotal < (float)$coupon['min_order']) {
            Response::error('Minimum order of BDT ' . number_format((float)$coupon['min_order'], 2) . ' required.', 400);
        }

        $discount = $coupon['type'] === 'percentage'
            ? round($subtotal * ((float)$coupon['value'] / 100), 2)
            : min((float)$coupon['value'], $subtotal);

        Response::success([
            'code'     => $coupon['code'],
            'type'     => $coupon['type'],
            'value'    => (float)$coupon['value'],
            'discount' => $discount,
        ], 'Coupon applied.');
    }
}

class WishlistController
{
    public static function index(): void
    {
        $user = Auth::requireAuth();
        $db = Database::getInstance();
        $stmt = $db->prepare(
            'SELECT w.id AS wishlist_id, w.created_at AS wishlisted_at, p.*, c.name AS category_name, b.name AS brand_name
             FROM wishlist w
             JOIN products p ON p.id = w.product_id
             LEFT JOIN categories c ON c.id = p.category_id
             LEFT JOIN brands b ON b.id = p.brand_id
             WHERE w.user_id = ?
             ORDER BY w.created_at DESC'
        );
        $stmt->execute([$user['id']]);
        Response::success(['items' => array_map('productRow', $stmt->fetchAll())]);
    }

    public static function toggle(): void
    {
        $user = Auth::requireAuth();
        $data = getJsonInput();
        $productId = (int)($data['product_id'] ?? 0);
        if (!$productId) {
            Response::error('Product required.', 422);
        }

        $db = Database::getInstance();
        $check = $db->prepare('SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?');
        $check->execute([$user['id'], $productId]);
        $existing = $check->fetch();

        if ($existing) {
            $db->prepare('DELETE FROM wishlist WHERE id = ?')->execute([$existing['id']]);
            Response::success(['wishlisted' => false], 'Removed from wishlist.');
        }

        $db->prepare('INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)')->execute([$user['id'], $productId]);
        Response::success(['wishlisted' => true], 'Added to wishlist.', 201);
    }
}
