<?php
/**
 * Shared utility functions
 */

function slugify(string $text): string
{
    $text = strtolower(trim($text));
    $text = preg_replace('/[^a-z0-9]+/', '-', $text);
    return trim($text, '-') ?: 'item';
}

function generateOrderNumber(): string
{
    return 'LM' . date('ymd') . strtoupper(bin2hex(random_bytes(3)));
}

function generateOtp(int $length = 6): string
{
    $max = (10 ** $length) - 1;
    return str_pad((string)random_int(0, $max), $length, '0', STR_PAD_LEFT);
}

function getJsonInput(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function requestMethod(): string
{
    return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}

function requestPath(): string
{
    $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    // Strip base path if deployed under /loomify/backend/api
    $uri = preg_replace('#^.*/api#', '', $uri);
    return rtrim($uri, '/') ?: '/';
}

function logActivity(?int $adminId, string $action, string $details = ''): void
{
    try {
        $db = Database::getInstance();
        $stmt = $db->prepare('INSERT INTO activity_logs (admin_id, action, details, ip_address) VALUES (?, ?, ?, ?)');
        $stmt->execute([
            $adminId,
            $action,
            $details,
            $_SERVER['REMOTE_ADDR'] ?? null,
        ]);
    } catch (Throwable $e) {
        error_log('Activity log failed: ' . $e->getMessage());
    }
}

function secureUpload(array $file, string $subdir = 'products'): ?string
{
    $config = require __DIR__ . '/../config/app.php';
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        return null;
    }
    if (($file['size'] ?? 0) > $config['max_upload_size']) {
        Response::error('File too large. Max 5MB.', 422);
    }
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $config['allowed_images'], true)) {
        Response::error('Invalid image type.', 422);
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    $allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!in_array($mime, $allowedMimes, true)) {
        Response::error('Invalid image content.', 422);
    }
    $dir = rtrim($config['upload_path'], '/') . '/' . $subdir;
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $filename = uniqid('img_', true) . '.' . $ext;
    $dest = $dir . '/' . $filename;
    if (!move_uploaded_file($file['tmp_name'], $dest)) {
        Response::error('Failed to upload file.', 500);
    }
    return $subdir . '/' . $filename;
}

function productRow(array $row): array
{
    $row['price'] = (float)$row['price'];
    $row['discount_price'] = $row['discount_price'] !== null ? (float)$row['discount_price'] : null;
    $row['rating'] = (float)$row['rating'];
    $row['stock'] = (int)$row['stock'];
    $row['review_count'] = (int)$row['review_count'];
    $row['is_featured'] = (bool)$row['is_featured'];
    $row['is_trending'] = (bool)$row['is_trending'];
    $row['is_new'] = (bool)$row['is_new'];
    $row['is_flash_sale'] = (bool)$row['is_flash_sale'];
    $row['sizes'] = is_string($row['sizes'] ?? null) ? json_decode($row['sizes'], true) : ($row['sizes'] ?? []);
    $row['colors'] = is_string($row['colors'] ?? null) ? json_decode($row['colors'], true) : ($row['colors'] ?? []);
    $final = $row['discount_price'] ?? $row['price'];
    $row['final_price'] = (float)$final;
    $row['discount_percent'] = $row['discount_price']
        ? (int)round((($row['price'] - $row['discount_price']) / $row['price']) * 100)
        : 0;
    return $row;
}
