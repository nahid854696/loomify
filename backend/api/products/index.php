<?php
require_once __DIR__ . '/../bootstrap.php';

apiRun(static function (): void {
    ProductController::index();
});
