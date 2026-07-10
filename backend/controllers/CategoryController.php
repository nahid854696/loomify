<?php
/**
 * Category & Brand Controllers
 */

class CategoryController
{
    public static function index(): void
    {
        $db = Database::getInstance();
        $admin = Auth::resolveUser();
        $sql = 'SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = "active") AS product_count
                FROM categories c';
        if (!$admin || $admin['role'] !== 'admin') {
            $sql .= ' WHERE c.status = "active"';
        }
        $sql .= ' ORDER BY c.name ASC';
        $rows = $db->query($sql)->fetchAll();
        Response::success(['categories' => $rows]);
    }

    public static function store(): void
    {
        $admin = Auth::requireAdmin();
        $data = getJsonInput();
        $v = new Validator($data);
        $v->required('name', 'Name');
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        $db = Database::getInstance();
        $slug = slugify($data['name']);
        $stmt = $db->prepare('INSERT INTO categories (name, slug, description, image, parent_id, status) VALUES (?,?,?,?,?,?)');
        $stmt->execute([
            Validator::sanitize($data['name']),
            $slug,
            $data['description'] ?? '',
            $data['image'] ?? null,
            $data['parent_id'] ?? null,
            $data['status'] ?? 'active',
        ]);
        $id = (int)$db->lastInsertId();
        logActivity((int)$admin['id'], 'category.create', $data['name']);
        Response::success(['id' => $id], 'Category created.', 201);
    }

    public static function update(string $id): void
    {
        $admin = Auth::requireAdmin();
        $data = getJsonInput();
        $db = Database::getInstance();
        $fields = [];
        $params = [];
        foreach (['name', 'description', 'image', 'status', 'parent_id'] as $f) {
            if (array_key_exists($f, $data)) {
                $fields[] = "$f = ?";
                $params[] = $data[$f];
            }
        }
        if (isset($data['name'])) {
            $fields[] = 'slug = ?';
            $params[] = slugify($data['name']);
        }
        if (!$fields) {
            Response::error('No fields to update.', 422);
        }
        $params[] = (int)$id;
        $db->prepare('UPDATE categories SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
        logActivity((int)$admin['id'], 'category.update', "Category #$id");
        Response::success(null, 'Category updated.');
    }

    public static function destroy(string $id): void
    {
        $admin = Auth::requireAdmin();
        $db = Database::getInstance();
        try {
            $stmt = $db->prepare('DELETE FROM categories WHERE id = ?');
            $stmt->execute([(int)$id]);
            if ($stmt->rowCount() === 0) {
                Response::notFound('Category not found.');
            }
        } catch (PDOException $e) {
            Response::error('Cannot delete category with linked products.', 409);
        }
        logActivity((int)$admin['id'], 'category.delete', "Category #$id");
        Response::success(null, 'Category deleted.');
    }
}

class BrandController
{
    public static function index(): void
    {
        $db = Database::getInstance();
        $rows = $db->query('SELECT * FROM brands WHERE status = "active" ORDER BY name')->fetchAll();
        Response::success(['brands' => $rows]);
    }

    public static function adminIndex(): void
    {
        Auth::requireAdmin();
        $db = Database::getInstance();
        $rows = $db->query('SELECT * FROM brands ORDER BY name')->fetchAll();
        Response::success(['brands' => $rows]);
    }

    public static function store(): void
    {
        $admin = Auth::requireAdmin();
        $data = getJsonInput();
        $v = new Validator($data);
        $v->required('name', 'Name');
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }
        $db = Database::getInstance();
        $stmt = $db->prepare('INSERT INTO brands (name, slug, logo, status) VALUES (?,?,?,?)');
        $stmt->execute([
            Validator::sanitize($data['name']),
            slugify($data['name']),
            $data['logo'] ?? null,
            $data['status'] ?? 'active',
        ]);
        $id = (int)$db->lastInsertId();
        logActivity((int)$admin['id'], 'brand.create', $data['name']);
        Response::success(['id' => $id], 'Brand created.', 201);
    }
}
