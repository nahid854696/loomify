<?php
require_once __DIR__ . '/../bootstrap.php';

apiRun(static function (): void {
    if (requestMethod() !== 'POST') {
        Response::error('POST method required.', 405);
    }

    Auth::requireAdmin();
    if (empty($_FILES['file'])) {
        Response::error('Product image is required.', 422);
    }

    $path = secureUpload($_FILES['file'], 'products');
    Response::success([
        'path' => $path,
        'url' => assetUrl($path),
    ], 'Product image uploaded.', 201);
});
