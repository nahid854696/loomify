<?php
/**
 * Order Controller
 */

class OrderController
{
    public static function checkout(): void
    {
        $user = Auth::requireVerified();
        $data = getJsonInput();

        $v = new Validator($data);
        $v->required('billing_name', 'Billing name')
          ->required('billing_email', 'Billing email')->email('billing_email')
          ->required('billing_phone', 'Phone')
          ->required('shipping_address', 'Shipping address');
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        $db = Database::getInstance();
        $cartStmt = $db->prepare(
            'SELECT ci.*, p.name, p.thumbnail, p.price, p.discount_price, p.stock, p.status
             FROM cart_items ci JOIN products p ON p.id = ci.product_id
             WHERE ci.user_id = ?'
        );
        $cartStmt->execute([$user['id']]);
        $items = $cartStmt->fetchAll();
        if (!$items) {
            Response::error('Cart is empty.', 400);
        }

        $subtotal = 0;
        foreach ($items as $item) {
            if ($item['status'] !== 'active') {
                Response::error("Product {$item['name']} is unavailable.", 400);
            }
            if ((int)$item['stock'] < (int)$item['quantity']) {
                Response::error("Insufficient stock for {$item['name']}.", 400);
            }
            $unit = $item['discount_price'] !== null ? (float)$item['discount_price'] : (float)$item['price'];
            $subtotal += $unit * (int)$item['quantity'];
        }

        $discount = 0;
        $couponCode = null;
        if (!empty($data['coupon_code'])) {
            $code = strtoupper(trim($data['coupon_code']));
            $cStmt = $db->prepare(
                'SELECT * FROM coupons WHERE code = ? AND status = "active"
                 AND (expires_at IS NULL OR expires_at > NOW())
                 AND (max_uses IS NULL OR used_count < max_uses) LIMIT 1'
            );
            $cStmt->execute([$code]);
            $coupon = $cStmt->fetch();
            if ($coupon && $subtotal >= (float)$coupon['min_order']) {
                $discount = $coupon['type'] === 'percentage'
                    ? round($subtotal * ((float)$coupon['value'] / 100), 2)
                    : min((float)$coupon['value'], $subtotal);
                $couponCode = $coupon['code'];
            }
        }

        $config = require __DIR__ . '/../config/app.php';
        $afterDiscount = $subtotal - $discount;
        $shipping = $afterDiscount >= $config['free_shipping_min'] ? 0 : $config['shipping_flat'];
        $tax = round($afterDiscount * ($config['tax_rate'] / 100), 2);
        $grand = round($afterDiscount + $shipping + $tax, 2);

        $paymentMethod = strtolower(trim((string)($data['payment_method'] ?? 'cod')));
        $allowedMethods = ['cod', 'bkash', 'nagad'];
        if (!in_array($paymentMethod, $allowedMethods, true)) {
            Response::error('Invalid payment method.', 422);
        }
        $paymentReference = isset($data['payment_reference']) ? Validator::sanitize((string)$data['payment_reference']) : null;
        if (in_array($paymentMethod, ['bkash', 'nagad'], true) && !$paymentReference) {
            Response::error('Payment reference is required for bKash and Nagad orders.', 422);
        }
        $paymentStatus = $paymentMethod === 'cod' ? 'pending' : 'paid';
        $orderNumber = generateOrderNumber();

        try {
            $db->beginTransaction();

            $orderStmt = $db->prepare(
                'INSERT INTO orders (order_number, user_id, status, payment_method, payment_status, payment_reference,
                 subtotal, discount, shipping_cost, tax, grand_total, coupon_code,
                 billing_name, billing_email, billing_phone, shipping_address, notes)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
            );
            $orderStmt->execute([
                $orderNumber,
                $user['id'],
                'pending',
                $paymentMethod,
                $paymentStatus,
                $paymentReference,
                $subtotal,
                $discount,
                $shipping,
                $tax,
                $grand,
                $couponCode,
                Validator::sanitize($data['billing_name']),
                strtolower(trim($data['billing_email'])),
                Validator::sanitize($data['billing_phone']),
                Validator::sanitize($data['shipping_address']),
                $data['notes'] ?? null,
            ]);
            $orderId = (int)$db->lastInsertId();

            $itemStmt = $db->prepare(
                'INSERT INTO order_items (order_id, product_id, product_name, product_image, size, color, price, quantity, total)
                 VALUES (?,?,?,?,?,?,?,?,?)'
            );
            $stockStmt = $db->prepare('UPDATE products SET stock = stock - ?, sold_count = sold_count + ? WHERE id = ?');

            foreach ($items as $item) {
                $unit = $item['discount_price'] !== null ? (float)$item['discount_price'] : (float)$item['price'];
                $line = $unit * (int)$item['quantity'];
                $itemStmt->execute([
                    $orderId,
                    $item['product_id'],
                    $item['name'],
                    $item['thumbnail'],
                    $item['size'],
                    $item['color'],
                    $unit,
                    $item['quantity'],
                    $line,
                ]);
                $stockStmt->execute([$item['quantity'], $item['quantity'], $item['product_id']]);
            }

            if ($couponCode) {
                $db->prepare('UPDATE coupons SET used_count = used_count + 1 WHERE code = ?')->execute([$couponCode]);
            }

            $db->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$user['id']]);

            $db->prepare(
                'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)'
            )->execute([
                $user['id'],
                'Order Placed',
                "Your order #$orderNumber has been placed successfully.",
                'order',
            ]);

            $db->commit();
        } catch (Throwable $e) {
            $db->rollBack();
            Response::error('Checkout failed: ' . $e->getMessage(), 500);
        }

        $order = [
            'id' => $orderId,
            'order_number' => $orderNumber,
            'status' => 'pending',
            'grand_total' => $grand,
            'payment_method' => $paymentMethod,
            'payment_reference' => $paymentReference,
        ];

        Mailer::orderConfirmation($data['billing_email'], $data['billing_name'], $order);

        Response::success(['order' => $order], 'Order placed successfully.', 201);
    }

    public static function myOrders(): void
    {
        $user = Auth::requireAuth();
        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC');
        $stmt->execute([$user['id']]);
        $orders = $stmt->fetchAll();

        $itemStmt = $db->prepare('SELECT * FROM order_items WHERE order_id = ?');
        foreach ($orders as &$order) {
            $itemStmt->execute([$order['id']]);
            $order['items'] = $itemStmt->fetchAll();
            $order['subtotal'] = (float)$order['subtotal'];
            $order['grand_total'] = (float)$order['grand_total'];
        }

        Response::success(['orders' => $orders]);
    }

    public static function show(string $id): void
    {
        $user = Auth::requireAuth();
        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT * FROM orders WHERE id = ? OR order_number = ? LIMIT 1');
        $stmt->execute([$id, $id]);
        $order = $stmt->fetch();
        if (!$order) {
            Response::notFound('Order not found.');
        }
        if ($user['role'] !== 'admin' && (int)$order['user_id'] !== (int)$user['id']) {
            Response::forbidden();
        }
        $items = $db->prepare('SELECT * FROM order_items WHERE order_id = ?');
        $items->execute([$order['id']]);
        $order['items'] = $items->fetchAll();
        Response::success(['order' => $order]);
    }

    public static function adminIndex(): void
    {
        Auth::requireAdmin();
        $db = Database::getInstance();
        $status = $_GET['status'] ?? null;
        if ($status) {
            $stmt = $db->prepare(
                'SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
                 FROM orders o JOIN users u ON u.id = o.user_id
                 WHERE o.status = ? ORDER BY o.created_at DESC'
            );
            $stmt->execute([$status]);
        } else {
            $stmt = $db->query(
                'SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
                 FROM orders o JOIN users u ON u.id = o.user_id
                 ORDER BY o.created_at DESC'
            );
        }
        Response::success(['orders' => $stmt->fetchAll()]);
    }

    public static function updateStatus(string $id): void
    {
        $admin = Auth::requireAdmin();
        $data = getJsonInput();
        $status = $data['status'] ?? '';
        $allowed = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
        if (!in_array($status, $allowed, true)) {
            Response::error('Invalid status.', 422);
        }

        $db = Database::getInstance();
        $stmt = $db->prepare(
            'SELECT o.*, u.email, u.full_name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?'
        );
        $stmt->execute([(int)$id]);
        $order = $stmt->fetch();
        if (!$order) {
            Response::notFound('Order not found.');
        }

        $db->prepare('UPDATE orders SET status = ? WHERE id = ?')->execute([$status, (int)$id]);
        $order['status'] = $status;

        $db->prepare(
            'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)'
        )->execute([
            $order['user_id'],
            'Order Status Updated',
            "Order #{$order['order_number']} is now $status.",
            'order',
        ]);

        Mailer::orderStatusUpdate($order['email'], $order['full_name'], $order);
        logActivity((int)$admin['id'], 'order.status', "Order #{$order['order_number']} -> $status");

        Response::success(null, 'Order status updated.');
    }
}
