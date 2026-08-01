<?php
/** Shared bootstrap for dedicated REST endpoint files. */

declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '0');

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../helpers/Database.php';
require_once __DIR__ . '/../helpers/Response.php';
require_once __DIR__ . '/../helpers/Validator.php';
require_once __DIR__ . '/../helpers/Auth.php';
require_once __DIR__ . '/../helpers/Mailer.php';
require_once __DIR__ . '/../helpers/helpers.php';
require_once __DIR__ . '/../controllers/ProductController.php';
require_once __DIR__ . '/../controllers/CategoryController.php';
require_once __DIR__ . '/../controllers/ContentController.php';

$config = file_exists(__DIR__ . '/../config/app.production.php')
    ? require __DIR__ . '/../config/app.production.php'
    : require __DIR__ . '/../config/app.php';
date_default_timezone_set($config['timezone']);
Auth::startSession();

function apiRun(callable $handler): void
{
    global $config;

    try {
        $handler();
    } catch (PDOException $e) {
        error_log('DB Error: ' . $e->getMessage());
        Response::error($config['debug'] ? 'Database error: ' . $e->getMessage() : 'Database error.', 500);
    } catch (Throwable $e) {
        error_log('API Error: ' . $e->getMessage());
        Response::error($config['debug'] ? $e->getMessage() : 'Server error.', 500);
    }
}
