<?php
require_once __DIR__ . '/../bootstrap.php';

apiRun(static function (): void {
    if (requestMethod() !== 'PUT' && requestMethod() !== 'PATCH') {
        Response::error('PUT or PATCH method required.', 405);
    }
    $id = trim((string)($_GET['id'] ?? ''));
    if ($id === '') {
        Response::error('Product id is required.', 422);
    }
    ProductController::update($id);
});
