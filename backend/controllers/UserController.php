<?php
/**
 * User Profile, Addresses, Reviews, Contact, Newsletter, Admin
 */

class UserController
{
    public static function updateProfile(): void
    {
        $user = Auth::requireAuth();
        $data = getJsonInput();
        $db = Database::getInstance();

        $fields = [];
        $params = [];
        foreach (['full_name', 'username', 'phone'] as $f) {
            if (isset($data[$f])) {
                $fields[] = "$f = ?";
                $params[] = Validator::sanitize($data[$f]);
            }
        }
        if (isset($data['avatar'])) {
            $fields[] = 'avatar = ?';
            $params[] = $data['avatar'];
        }
        if (!$fields) {
            Response::error('No fields to update.', 422);
        }

        if (isset($data['username'])) {
            $chk = $db->prepare('SELECT id FROM users WHERE username = ? AND id != ?');
            $chk->execute([$data['username'], $user['id']]);
            if ($chk->fetch()) {
                Response::error('Username already taken.', 409);
            }
        }

        $params[] = $user['id'];
        $db->prepare('UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);

        $fresh = Auth::user();
        Response::success(['user' => $fresh], 'Profile updated.');
    }

    public static function changePassword(): void
    {
        $user = Auth::requireAuth();
        $data = getJsonInput();
        $current = $data['current_password'] ?? '';
        $new = $data['new_password'] ?? '';
        $confirm = $data['confirm_password'] ?? '';

        if (strlen($new) < 8 || $new !== $confirm) {
            Response::error('New password must be 8+ characters and match confirmation.', 422);
        }

        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT password FROM users WHERE id = ?');
        $stmt->execute([$user['id']]);
        $row = $stmt->fetch();
        if (!$row || !password_verify($current, $row['password'])) {
            Response::error('Current password is incorrect.', 400);
        }

        $hash = password_hash($new, PASSWORD_BCRYPT);
        $db->prepare('UPDATE users SET password = ? WHERE id = ?')->execute([$hash, $user['id']]);
        Response::success(null, 'Password changed successfully.');
    }

    public static function addresses(): void
    {
        $user = Auth::requireAuth();
        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC');
        $stmt->execute([$user['id']]);
        Response::success(['addresses' => $stmt->fetchAll()]);
    }

    public static function addAddress(): void
    {
        $user = Auth::requireAuth();
        $data = getJsonInput();
        $v = new Validator($data);
        $v->required('full_name')->required('phone')->required('address_line1')
          ->required('city')->required('state')->required('postal_code');
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        $db = Database::getInstance();
        if (!empty($data['is_default'])) {
            $db->prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?')->execute([$user['id']]);
        }

        $stmt = $db->prepare(
            'INSERT INTO addresses (user_id, label, full_name, phone, address_line1, address_line2, city, state, postal_code, country, is_default)
             VALUES (?,?,?,?,?,?,?,?,?,?,?)'
        );
        $stmt->execute([
            $user['id'],
            $data['label'] ?? 'Home',
            Validator::sanitize($data['full_name']),
            Validator::sanitize($data['phone']),
            Validator::sanitize($data['address_line1']),
            $data['address_line2'] ?? null,
            Validator::sanitize($data['city']),
            Validator::sanitize($data['state']),
            Validator::sanitize($data['postal_code']),
            $data['country'] ?? 'Pakistan',
            !empty($data['is_default']) ? 1 : 0,
        ]);
        Response::success(['id' => (int)$db->lastInsertId()], 'Address added.', 201);
    }

    public static function deleteAddress(string $id): void
    {
        $user = Auth::requireAuth();
        $db = Database::getInstance();
        $db->prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?')->execute([(int)$id, $user['id']]);
        Response::success(null, 'Address deleted.');
    }

    public static function notifications(): void
    {
        $user = Auth::requireAuth();
        $db = Database::getInstance();
        $stmt = $db->prepare(
            'SELECT * FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 50'
        );
        $stmt->execute([$user['id']]);
        Response::success(['notifications' => $stmt->fetchAll()]);
    }

    public static function markNotificationRead(string $id): void
    {
        $user = Auth::requireAuth();
        $db = Database::getInstance();
        $db->prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR user_id IS NULL)')
           ->execute([(int)$id, $user['id']]);
        Response::success(null, 'Marked as read.');
    }

    public static function recentlyViewed(): void
    {
        $user = Auth::requireAuth();
        $db = Database::getInstance();
        $stmt = $db->prepare(
            'SELECT p.*, c.name AS category_name, b.name AS brand_name
             FROM recently_viewed rv
             JOIN products p ON p.id = rv.product_id
             LEFT JOIN categories c ON c.id = p.category_id
             LEFT JOIN brands b ON b.id = p.brand_id
             WHERE rv.user_id = ? AND p.status = "active"
             ORDER BY rv.viewed_at DESC LIMIT 12'
        );
        $stmt->execute([$user['id']]);
        Response::success(['products' => array_map('productRow', $stmt->fetchAll())]);
    }
}

class ReviewController
{
    public static function store(): void
    {
        $user = Auth::requireVerified();
        $data = getJsonInput();
        $productId = (int)($data['product_id'] ?? 0);
        $rating = (int)($data['rating'] ?? 0);
        if (!$productId || $rating < 1 || $rating > 5) {
            Response::error('Product and rating (1-5) required.', 422);
        }

        $db = Database::getInstance();
        // Verified purchase check (optional soft check)
        $purchased = $db->prepare(
            'SELECT oi.id FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
             WHERE o.user_id = ? AND oi.product_id = ? AND o.status = "delivered" LIMIT 1'
        );
        $purchased->execute([$user['id'], $productId]);

        $stmt = $db->prepare(
            'INSERT INTO reviews (product_id, user_id, rating, title, comment, images, status)
             VALUES (?,?,?,?,?,?, "approved")'
        );
        $stmt->execute([
            $productId,
            $user['id'],
            $rating,
            isset($data['title']) ? Validator::sanitize($data['title']) : null,
            $data['comment'] ?? null,
            isset($data['images']) ? json_encode($data['images']) : null,
        ]);

        // Recalculate product rating
        $avg = $db->prepare('SELECT AVG(rating) AS avg_r, COUNT(*) AS cnt FROM reviews WHERE product_id = ? AND status = "approved"');
        $avg->execute([$productId]);
        $stats = $avg->fetch();
        $db->prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?')
           ->execute([round((float)$stats['avg_r'], 2), (int)$stats['cnt'], $productId]);

        Response::success([
            'id' => (int)$db->lastInsertId(),
            'verified_purchase' => (bool)$purchased->fetch(),
        ], 'Review submitted.', 201);
    }
}

class ContactController
{
    public static function store(): void
    {
        $data = getJsonInput();
        $v = new Validator($data);
        $v->required('name')->required('email')->email('email')->required('subject')->required('message');
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        $db = Database::getInstance();
        $stmt = $db->prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?,?,?,?)');
        $stmt->execute([
            Validator::sanitize($data['name']),
            strtolower(trim($data['email'])),
            Validator::sanitize($data['subject']),
            Validator::sanitize($data['message']),
        ]);
        Response::success(null, 'Message sent successfully. We will get back to you soon.', 201);
    }

    public static function adminIndex(): void
    {
        Auth::requireAdmin();
        $db = Database::getInstance();
        $rows = $db->query('SELECT * FROM contact_messages ORDER BY created_at DESC')->fetchAll();
        Response::success(['messages' => $rows]);
    }
}

class NewsletterController
{
    public static function subscribe(): void
    {
        $data = getJsonInput();
        $email = strtolower(trim($data['email'] ?? ''));
        if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Valid email required.', 422);
        }
        $db = Database::getInstance();
        try {
            $db->prepare('INSERT INTO newsletter (email) VALUES (?)')->execute([$email]);
        } catch (PDOException $e) {
            Response::success(null, 'You are already subscribed.');
        }
        Response::success(null, 'Subscribed successfully!', 201);
    }
}

class CouponController
{
    public static function index(): void
    {
        Auth::requireAdmin();
        $db = Database::getInstance();
        Response::success(['coupons' => $db->query('SELECT * FROM coupons ORDER BY created_at DESC')->fetchAll()]);
    }

    public static function store(): void
    {
        $admin = Auth::requireAdmin();
        $data = getJsonInput();
        $v = new Validator($data);
        $v->required('code')->required('type')->required('value');
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }
        $db = Database::getInstance();
        $stmt = $db->prepare(
            'INSERT INTO coupons (code, type, value, min_order, max_uses, expires_at, status) VALUES (?,?,?,?,?,?,?)'
        );
        $stmt->execute([
            strtoupper(trim($data['code'])),
            $data['type'] === 'percentage' ? 'percentage' : 'fixed',
            (float)$data['value'],
            (float)($data['min_order'] ?? 0),
            $data['max_uses'] ?? null,
            $data['expires_at'] ?? null,
            $data['status'] ?? 'active',
        ]);
        $id = (int)$db->lastInsertId();
        logActivity((int)$admin['id'], 'coupon.create', $data['code']);
        Response::success(['id' => $id], 'Coupon created.', 201);
    }

    public static function destroy(string $id): void
    {
        $admin = Auth::requireAdmin();
        $db = Database::getInstance();
        $db->prepare('DELETE FROM coupons WHERE id = ?')->execute([(int)$id]);
        logActivity((int)$admin['id'], 'coupon.delete', "Coupon #$id");
        Response::success(null, 'Coupon deleted.');
    }
}

class AdminController
{
    public static function dashboard(): void
    {
        Auth::requireAdmin();
        $db = Database::getInstance();

        $stats = [
            'total_products'    => (int)$db->query('SELECT COUNT(*) FROM products')->fetchColumn(),
            'total_categories'  => (int)$db->query('SELECT COUNT(*) FROM categories')->fetchColumn(),
            'total_users'       => (int)$db->query('SELECT COUNT(*) FROM users WHERE role = "customer"')->fetchColumn(),
            'verified_users'    => (int)$db->query('SELECT COUNT(*) FROM users WHERE role = "customer" AND is_verified = 1')->fetchColumn(),
            'total_orders'      => (int)$db->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
            'pending_orders'    => (int)$db->query('SELECT COUNT(*) FROM orders WHERE status = "pending"')->fetchColumn(),
            'processing_orders' => (int)$db->query('SELECT COUNT(*) FROM orders WHERE status = "processing"')->fetchColumn(),
            'delivered_orders'  => (int)$db->query('SELECT COUNT(*) FROM orders WHERE status = "delivered"')->fetchColumn(),
            'cancelled_orders'  => (int)$db->query('SELECT COUNT(*) FROM orders WHERE status = "cancelled"')->fetchColumn(),
            'total_revenue'     => (float)$db->query('SELECT COALESCE(SUM(grand_total),0) FROM orders WHERE status != "cancelled"')->fetchColumn(),
            'low_stock'         => (int)$db->query('SELECT COUNT(*) FROM products WHERE stock <= 10 AND status = "active"')->fetchColumn(),
        ];

        $monthly = $db->query(
            'SELECT DATE_FORMAT(created_at, "%Y-%m") AS month, SUM(grand_total) AS revenue, COUNT(*) AS orders
             FROM orders WHERE status != "cancelled" AND created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
             GROUP BY DATE_FORMAT(created_at, "%Y-%m")
             ORDER BY month ASC'
        )->fetchAll();

        $recentOrders = $db->query(
            'SELECT o.*, u.full_name AS customer_name FROM orders o
             JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC LIMIT 8'
        )->fetchAll();

        $recentCustomers = $db->query(
            'SELECT id, full_name, email, is_verified, created_at FROM users
             WHERE role = "customer" ORDER BY created_at DESC LIMIT 8'
        )->fetchAll();

        $lowStockProducts = $db->query(
            'SELECT id, name, sku, stock, thumbnail FROM products WHERE stock <= 10 AND status = "active" ORDER BY stock ASC LIMIT 10'
        )->fetchAll();

        Response::success([
            'stats' => $stats,
            'monthly_sales' => $monthly,
            'recent_orders' => $recentOrders,
            'recent_customers' => $recentCustomers,
            'low_stock_products' => $lowStockProducts,
        ]);
    }

    public static function users(): void
    {
        Auth::requireAdmin();
        $db = Database::getInstance();
        $rows = $db->query(
            'SELECT id, full_name, username, email, phone, role, is_verified, status, created_at
             FROM users ORDER BY created_at DESC'
        )->fetchAll();
        Response::success(['users' => $rows]);
    }

    public static function updateUserStatus(string $id): void
    {
        $admin = Auth::requireAdmin();
        $data = getJsonInput();
        $status = ($data['status'] ?? '') === 'blocked' ? 'blocked' : 'active';
        $db = Database::getInstance();
        $db->prepare('UPDATE users SET status = ? WHERE id = ? AND role != "admin"')->execute([$status, (int)$id]);
        logActivity((int)$admin['id'], 'user.status', "User #$id -> $status");
        Response::success(null, 'User status updated.');
    }

    public static function settings(): void
    {
        Auth::requireAdmin();
        $db = Database::getInstance();
        $rows = $db->query('SELECT setting_key, setting_value FROM settings')->fetchAll();
        $settings = [];
        foreach ($rows as $r) {
            $settings[$r['setting_key']] = $r['setting_value'];
        }
        Response::success(['settings' => $settings]);
    }

    public static function updateSettings(): void
    {
        $admin = Auth::requireAdmin();
        $data = getJsonInput();
        $db = Database::getInstance();
        $stmt = $db->prepare(
            'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
        );
        foreach ($data as $key => $value) {
            if (is_string($key) && (is_string($value) || is_numeric($value))) {
                $stmt->execute([$key, (string)$value]);
            }
        }
        logActivity((int)$admin['id'], 'settings.update', 'Updated settings');
        Response::success(null, 'Settings saved.');
    }

    public static function activityLogs(): void
    {
        Auth::requireAdmin();
        $db = Database::getInstance();
        $rows = $db->query(
            'SELECT al.*, u.full_name AS admin_name FROM activity_logs al
             LEFT JOIN users u ON u.id = al.admin_id
             ORDER BY al.created_at DESC LIMIT 100'
        )->fetchAll();
        Response::success(['logs' => $rows]);
    }
}
