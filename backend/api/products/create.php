<?php
require_once __DIR__ . '/../bootstrap.php';

apiRun(static function (): void {
    if (requestMethod() !== 'POST') {
        Response::error('POST method required.', 405);
    }
    ProductController::store();
});
