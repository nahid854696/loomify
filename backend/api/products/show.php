<?php
require_once __DIR__ . '/../bootstrap.php';

apiRun(static function (): void {
    $id = trim((string)($_GET['id'] ?? ''));
    if ($id === '') {
        Response::error('Product id or slug is required.', 422);
    }
    ProductController::show($id);
});
