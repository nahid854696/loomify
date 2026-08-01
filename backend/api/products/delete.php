<?php
require_once __DIR__ . '/../bootstrap.php';

apiRun(static function (): void {
    if (requestMethod() !== 'DELETE') {
        Response::error('DELETE method required.', 405);
    }
    $id = trim((string)($_GET['id'] ?? ''));
    if ($id === '') {
        Response::error('Product id is required.', 422);
    }
    ProductController::destroy($id);
});
