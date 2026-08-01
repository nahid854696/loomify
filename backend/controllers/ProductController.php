<?php
/**
 * Product Controller
 */

class ProductController
{
    public static function index(): void
    {
        $db = Database::getInstance();
        $where = ['p.status = "active"'];
        $params = [];

        if (!empty($_GET['category'])) {
            $where[] = '(c.slug = ? OR c.id = ?)';
            $params[] = $_GET['category'];
            $params[] = $_GET['category'];
        }
        if (!empty($_GET['brand'])) {
            $where[] = '(b.slug = ? OR b.id = ?)';
            $params[] = $_GET['brand'];
            $params[] = $_GET['brand'];
        }
        if (!empty($_GET['search'])) {
            $where[] = '(p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)';
            $q = '%' . $_GET['search'] . '%';
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
        }
        if (isset($_GET['min_price']) && $_GET['min_price'] !== '') {
            $where[] = 'COALESCE(p.discount_price, p.price) >= ?';
            $params[] = (float)$_GET['min_price'];
        }
        if (isset($_GET['max_price']) && $_GET['max_price'] !== '') {
            $where[] = 'COALESCE(p.discount_price, p.price) <= ?';
            $params[] = (float)$_GET['max_price'];
        }
        if (!empty($_GET['color'])) {
            $where[] = 'JSON_SEARCH(p.colors, "one", ?) IS NOT NULL';
            $params[] = $_GET['color'];
        }
        if (!empty($_GET['size'])) {
            $where[] = 'JSON_SEARCH(p.sizes, "one", ?) IS NOT NULL';
            $params[] = $_GET['size'];
        }
        if (!empty($_GET['featured'])) {
            $where[] = 'p.is_featured = 1';
        }
        if (!empty($_GET['trending'])) {
            $where[] = 'p.is_trending = 1';
        }
        if (!empty($_GET['new'])) {
            $where[] = 'p.is_new = 1';
        }
        if (!empty($_GET['flash'])) {
            $where[] = 'p.is_flash_sale = 1';
        }

        $sort = $_GET['sort'] ?? 'latest';
        $orderBy = match ($sort) {
            'price_asc'  => 'final_price ASC',
            'price_desc' => 'final_price DESC',
            'popular'    => 'p.sold_count DESC',
            'rating'     => 'p.rating DESC',
            default      => 'p.created_at DESC',
        };

        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = min(48, max(1, (int)($_GET['limit'] ?? 12)));
        $offset = ($page - 1) * $limit;

        $sqlWhere = implode(' AND ', $where);

        $countStmt = $db->prepare(
            "SELECT COUNT(*) FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             LEFT JOIN brands b ON b.id = p.brand_id
             WHERE $sqlWhere"
        );
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $stmt = $db->prepare(
            "SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                    b.name AS brand_name, b.slug AS brand_slug,
                    COALESCE(p.discount_price, p.price) AS final_price
             FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             LEFT JOIN brands b ON b.id = p.brand_id
             WHERE $sqlWhere
             ORDER BY $orderBy
             LIMIT $limit OFFSET $offset"
        );
        $stmt->execute($params);
        $rows = array_map('productRow', $stmt->fetchAll());

        Response::success([
            'products' => $rows,
            'pagination' => [
                'page'  => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => (int)ceil($total / $limit),
            ],
        ]);
    }

    public static function show(string $idOrSlug): void
    {
        $db = Database::getInstance();
        $stmt = $db->prepare(
            'SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                    b.name AS brand_name, b.slug AS brand_slug
             FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             LEFT JOIN brands b ON b.id = p.brand_id
             WHERE (p.id = ? OR p.slug = ?) AND p.status = "active"
             LIMIT 1'
        );
        $stmt->execute([$idOrSlug, $idOrSlug]);
        $product = $stmt->fetch();
        if (!$product) {
            Response::notFound('Product not found.');
        }

        $db->prepare('UPDATE products SET views = views + 1 WHERE id = ?')->execute([$product['id']]);

        $imgStmt = $db->prepare('SELECT id, image_path, sort_order FROM product_images WHERE product_id = ? ORDER BY sort_order');
        $imgStmt->execute([$product['id']]);
        $product = productRow($product);
        $product['images'] = array_map(static function (array $image): array {
            $image['image_path'] = assetUrl($image['image_path'] ?? null);
            return $image;
        }, $imgStmt->fetchAll());

        $revStmt = $db->prepare(
            'SELECT r.*, u.full_name, u.avatar FROM reviews r
             JOIN users u ON u.id = r.user_id
             WHERE r.product_id = ? AND r.status = "approved"
             ORDER BY r.created_at DESC LIMIT 20'
        );
        $revStmt->execute([$product['id']]);
        $product['reviews'] = $revStmt->fetchAll();

        // Related
        $rel = $db->prepare(
            'SELECT p.*, c.name AS category_name, b.name AS brand_name
             FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             LEFT JOIN brands b ON b.id = p.brand_id
             WHERE p.category_id = ? AND p.id != ? AND p.status = "active"
             ORDER BY p.sold_count DESC LIMIT 4'
        );
        $rel->execute([$product['category_id'], $product['id']]);
        $product['related'] = array_map('productRow', $rel->fetchAll());

        // Track recently viewed
        $user = Auth::resolveUser();
        if ($user) {
            $db->prepare(
                'INSERT INTO recently_viewed (user_id, product_id, viewed_at) VALUES (?, ?, NOW())
                 ON DUPLICATE KEY UPDATE viewed_at = NOW()'
            )->execute([$user['id'], $product['id']]);
        }

        Response::success(['product' => $product]);
    }

    public static function adminIndex(): void
    {
        Auth::requireAdmin();
        $db = Database::getInstance();
        $stmt = $db->query(
            'SELECT p.*, c.name AS category_name, b.name AS brand_name
             FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             LEFT JOIN brands b ON b.id = p.brand_id
             ORDER BY p.created_at DESC'
        );
        Response::success(['products' => array_map('productRow', $stmt->fetchAll())]);
    }

    public static function store(): void
    {
        $admin = Auth::requireAdmin();
        $data = getJsonInput();
        self::validateProduct($data);

        $db = Database::getInstance();
        $slug = slugify($data['name']);
        $slug = self::uniqueSlug($db, $slug);

        $stmt = $db->prepare(
            'INSERT INTO products (name, slug, sku, brand_id, category_id, description, specifications, features,
             price, discount_price, thumbnail, sizes, colors, stock, is_featured, is_trending, is_new, is_flash_sale, status)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
        );
        $stmt->execute([
            Validator::sanitize($data['name']),
            $slug,
            Validator::sanitize($data['sku']),
            $data['brand_id'] ?: null,
            (int)$data['category_id'],
            $data['description'] ?? '',
            $data['specifications'] ?? '',
            $data['features'] ?? '',
            (float)$data['price'],
            isset($data['discount_price']) && $data['discount_price'] !== '' ? (float)$data['discount_price'] : null,
            isset($data['thumbnail']) && is_string($data['thumbnail']) ? trim($data['thumbnail']) : ($data['thumbnail'] ?? null),
            json_encode($data['sizes'] ?? []),
            json_encode($data['colors'] ?? []),
            (int)($data['stock'] ?? 0),
            !empty($data['is_featured']) ? 1 : 0,
            !empty($data['is_trending']) ? 1 : 0,
            !empty($data['is_new']) ? 1 : 0,
            !empty($data['is_flash_sale']) ? 1 : 0,
            $data['status'] ?? 'active',
        ]);

        $id = (int)$db->lastInsertId();
        if (!empty($data['images']) && is_array($data['images'])) {
            $img = $db->prepare('INSERT INTO product_images (product_id, image_path, sort_order) VALUES (?,?,?)');
            foreach ($data['images'] as $i => $path) {
                $img->execute([$id, $path, $i]);
            }
        }

        logActivity((int)$admin['id'], 'product.create', "Created product #$id");
        Response::success(['id' => $id, 'slug' => $slug], 'Product created.', 201);
    }

    public static function update(string $id): void
    {
        $admin = Auth::requireAdmin();
        $data = getJsonInput();
        $db = Database::getInstance();

        $check = $db->prepare('SELECT id FROM products WHERE id = ?');
        $check->execute([(int)$id]);
        if (!$check->fetch()) {
            Response::notFound('Product not found.');
        }

        $fields = [];
        $params = [];
        $map = [
            'name', 'sku', 'brand_id', 'category_id', 'description', 'specifications', 'features',
            'price', 'discount_price', 'thumbnail', 'stock', 'status',
        ];
        foreach ($map as $f) {
            if (array_key_exists($f, $data)) {
                $fields[] = "$f = ?";
                if (in_array($f, ['price', 'discount_price'], true)) {
                    $params[] = $data[$f] === '' || $data[$f] === null ? null : (float)$data[$f];
                } elseif (in_array($f, ['brand_id', 'category_id', 'stock'], true)) {
                    $params[] = $data[$f] === '' || $data[$f] === null ? null : (int)$data[$f];
                } elseif ($f === 'thumbnail') {
                    // IMPORTANT: store the thumbnail URL raw.
                    // Validator::sanitize() runs htmlspecialchars() and corrupts
                    // "&" → "&amp;amp;" in image URLs, breaking rendering.
                    $params[] = is_string($data[$f]) ? trim($data[$f]) : $data[$f];
                } else {
                    $params[] = is_string($data[$f]) ? Validator::sanitize($data[$f]) : $data[$f];
                }
            }
        }
        foreach (['is_featured', 'is_trending', 'is_new', 'is_flash_sale'] as $flag) {
            if (array_key_exists($flag, $data)) {
                $fields[] = "$flag = ?";
                $params[] = !empty($data[$flag]) ? 1 : 0;
            }
        }
        if (isset($data['sizes'])) {
            $fields[] = 'sizes = ?';
            $params[] = json_encode($data['sizes']);
        }
        if (isset($data['colors'])) {
            $fields[] = 'colors = ?';
            $params[] = json_encode($data['colors']);
        }
        if (isset($data['name'])) {
            $fields[] = 'slug = ?';
            $params[] = self::uniqueSlug($db, slugify($data['name']), (int)$id);
        }

        if (!$fields) {
            Response::error('No fields to update.', 422);
        }

        $params[] = (int)$id;
        $db->prepare('UPDATE products SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);

        logActivity((int)$admin['id'], 'product.update', "Updated product #$id");
        Response::success(null, 'Product updated.');
    }

    public static function destroy(string $id): void
    {
        $admin = Auth::requireAdmin();
        $db = Database::getInstance();
        $stmt = $db->prepare('DELETE FROM products WHERE id = ?');
        $stmt->execute([(int)$id]);
        if ($stmt->rowCount() === 0) {
            Response::notFound('Product not found.');
        }
        logActivity((int)$admin['id'], 'product.delete', "Deleted product #$id");
        Response::success(null, 'Product deleted.');
    }

    public static function recommendations(): void
    {
        // Demo AI recommendation: based on popular + category affinity
        $db = Database::getInstance();
        $user = Auth::resolveUser();
        $params = [];
        $sql = 'SELECT p.*, c.name AS category_name, b.name AS brand_name FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                LEFT JOIN brands b ON b.id = p.brand_id
                WHERE p.status = "active"';

        if ($user) {
            $sql .= ' AND p.category_id IN (
                SELECT DISTINCT pr.category_id FROM recently_viewed rv
                JOIN products pr ON pr.id = rv.product_id
                WHERE rv.user_id = ?
                UNION
                SELECT DISTINCT pr2.category_id FROM wishlist w
                JOIN products pr2 ON pr2.id = w.product_id
                WHERE w.user_id = ?
            )';
            $params[] = $user['id'];
            $params[] = $user['id'];
        }

        $sql .= ' ORDER BY p.rating DESC, p.sold_count DESC LIMIT 8';
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        if (count($rows) < 4) {
            $fallback = $db->query(
                'SELECT p.*, c.name AS category_name, b.name AS brand_name FROM products p
                 LEFT JOIN categories c ON c.id = p.category_id
                 LEFT JOIN brands b ON b.id = p.brand_id
                 WHERE p.status = "active" ORDER BY p.sold_count DESC LIMIT 8'
            )->fetchAll();
            $rows = $fallback;
        }

        Response::success([
            'products' => array_map('productRow', $rows),
            'engine'   => 'demo-ai-affinity-v1',
        ]);
    }

    private static function validateProduct(array $data): void
    {
        $v = new Validator($data);
        $v->required('name', 'Name')->required('sku', 'SKU')
          ->required('category_id', 'Category')->required('price', 'Price');
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }
    }

    private static function uniqueSlug(PDO $db, string $slug, ?int $ignoreId = null): string
    {
        $base = $slug;
        $i = 1;
        while (true) {
            if ($ignoreId) {
                $stmt = $db->prepare('SELECT id FROM products WHERE slug = ? AND id != ?');
                $stmt->execute([$slug, $ignoreId]);
            } else {
                $stmt = $db->prepare('SELECT id FROM products WHERE slug = ?');
                $stmt->execute([$slug]);
            }
            if (!$stmt->fetch()) {
                return $slug;
            }
            $slug = $base . '-' . $i++;
        }
    }
}
