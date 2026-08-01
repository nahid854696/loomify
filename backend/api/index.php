<?php
/**
 * Loomify REST API Router
 * Entry point: /backend/api/index.php or rewrite to /api/*
 */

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
require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../controllers/ProductController.php';
require_once __DIR__ . '/../controllers/CategoryController.php';
require_once __DIR__ . '/../controllers/CartController.php';
require_once __DIR__ . '/../controllers/OrderController.php';
require_once __DIR__ . '/../controllers/UserController.php';
require_once __DIR__ . '/../controllers/ContentController.php';

// Prefer production config when deployed (same auto-detection as Database.php).
$config = file_exists(__DIR__ . '/../config/app.production.php')
    ? require __DIR__ . '/../config/app.production.php'
    : require __DIR__ . '/../config/app.php';
date_default_timezone_set($config['timezone']);
Auth::startSession();

$method = requestMethod();
$path = requestPath();

// Normalize path segments
$segments = array_values(array_filter(explode('/', $path)));
$resource = $segments[0] ?? '';
$id = $segments[1] ?? null;
$action = $segments[2] ?? null;

try {
    // Health
    if ($resource === '' || $resource === 'health') {
        Response::success(['status' => 'ok', 'app' => 'Loomify API', 'version' => '1.0.0']);
    }

    // -------------------- Auth --------------------
    if ($resource === 'auth') {
        match (true) {
            $method === 'POST' && $id === 'register'        => AuthController::register(),
            $method === 'POST' && $id === 'login'           => AuthController::login(),
            $method === 'POST' && $id === 'logout'          => AuthController::logout(),
            $method === 'GET'  && $id === 'me'              => AuthController::me(),
            $method === 'POST' && $id === 'verify-email'    => AuthController::verifyEmail(),
            $method === 'POST' && $id === 'forgot-password' => AuthController::forgotPassword(),
            $method === 'POST' && $id === 'reset-password'  => AuthController::resetPassword(),
            $method === 'POST' && $id === 'resend-otp'      => AuthController::resendOtp(),
            default => Response::notFound('Auth route not found.'),
        };
    }

    // -------------------- Products --------------------
    if ($resource === 'products') {
        match (true) {
            $method === 'GET' && $id === 'recommendations' => ProductController::recommendations(),
            $method === 'GET' && $id === null              => ProductController::index(),
            $method === 'GET' && $id !== null              => ProductController::show($id),
            default => Response::notFound('Product route not found.'),
        };
    }

    // -------------------- Categories --------------------
    if ($resource === 'categories') {
        match (true) {
            $method === 'GET' && $id === null    => CategoryController::index(),
            $method === 'POST' && $id === null   => CategoryController::store(),
            $method === 'PUT' && $id !== null    => CategoryController::update($id),
            $method === 'DELETE' && $id !== null => CategoryController::destroy($id),
            default => Response::notFound('Category route not found.'),
        };
    }

    // -------------------- Brands --------------------
    if ($resource === 'brands') {
        match (true) {
            $method === 'GET'  => BrandController::index(),
            $method === 'POST' => BrandController::store(),
            default => Response::notFound('Brand route not found.'),
        };
    }

    // -------------------- Cart --------------------
    if ($resource === 'cart') {
        match (true) {
            $method === 'GET' && $id === null              => CartController::index(),
            $method === 'POST' && $id === null             => CartController::add(),
            $method === 'POST' && $id === 'coupon'         => CartController::applyCoupon(),
            $method === 'PUT' && $id !== null              => CartController::update($id),
            $method === 'DELETE' && $id === 'clear'        => CartController::clear(),
            $method === 'DELETE' && $id !== null           => CartController::remove($id),
            default => Response::notFound('Cart route not found.'),
        };
    }

    // -------------------- Wishlist --------------------
    if ($resource === 'wishlist') {
        match (true) {
            $method === 'GET'  => WishlistController::index(),
            $method === 'POST' => WishlistController::toggle(),
            default => Response::notFound('Wishlist route not found.'),
        };
    }

    // -------------------- Orders --------------------
    if ($resource === 'orders') {
        match (true) {
            $method === 'POST' && $id === 'checkout' => OrderController::checkout(),
            $method === 'GET' && $id === null        => OrderController::myOrders(),
            $method === 'GET' && $id !== null        => OrderController::show($id),
            default => Response::notFound('Order route not found.'),
        };
    }

    // -------------------- User --------------------
    if ($resource === 'user') {
        match (true) {
            $method === 'PUT' && $id === 'profile'                => UserController::updateProfile(),
            $method === 'PUT' && $id === 'password'               => UserController::changePassword(),
            $method === 'GET' && $id === 'addresses'              => UserController::addresses(),
            $method === 'POST' && $id === 'addresses'             => UserController::addAddress(),
            $method === 'DELETE' && $id === 'addresses' && $action => UserController::deleteAddress($action),
            $method === 'GET' && $id === 'notifications'          => UserController::notifications(),
            $method === 'PUT' && $id === 'notifications' && $action => UserController::markNotificationRead($action),
            $method === 'GET' && $id === 'recently-viewed'        => UserController::recentlyViewed(),
            default => Response::notFound('User route not found.'),
        };
    }

    // -------------------- Reviews --------------------
    if ($resource === 'reviews' && $method === 'POST') {
        ReviewController::store();
    }

    // -------------------- Contact --------------------
    if ($resource === 'contact' && $method === 'POST') {
        ContactController::store();
    }

    // -------------------- Newsletter --------------------
    if ($resource === 'newsletter' && $method === 'POST') {
        NewsletterController::subscribe();
    }

    // -------------------- Homepage content --------------------
    if ($resource === 'content' && $id === 'home' && $method === 'GET') {
        ContentController::home();
    }

    // -------------------- Admin --------------------
    if ($resource === 'admin') {
        match (true) {
            $method === 'GET' && $id === 'dashboard'                 => AdminController::dashboard(),
            $method === 'GET' && $id === 'products'                  => ProductController::adminIndex(),
            $method === 'POST' && $id === 'products'                 => ProductController::store(),
            $method === 'PUT' && $id === 'products' && $action       => ProductController::update($action),
            $method === 'DELETE' && $id === 'products' && $action    => ProductController::destroy($action),
            $method === 'GET' && $id === 'orders'                    => OrderController::adminIndex(),
            $method === 'PUT' && $id === 'orders' && $action         => OrderController::updateStatus($action),
            $method === 'GET' && $id === 'users'                     => AdminController::users(),
            $method === 'PUT' && $id === 'users' && $action          => AdminController::updateUserStatus($action),
            $method === 'GET' && $id === 'coupons'                   => CouponController::index(),
            $method === 'POST' && $id === 'coupons'                  => CouponController::store(),
            $method === 'DELETE' && $id === 'coupons' && $action     => CouponController::destroy($action),
            $method === 'GET' && $id === 'messages'                  => ContactController::adminIndex(),
            $method === 'GET' && $id === 'settings'                  => AdminController::settings(),
            $method === 'PUT' && $id === 'settings'                  => AdminController::updateSettings(),
            $method === 'GET' && $id === 'logs'                      => AdminController::activityLogs(),
            $method === 'GET' && $id === 'brands'                    => BrandController::adminIndex(),
            default => Response::notFound('Admin route not found.'),
        };
    }

    // -------------------- Upload --------------------
    if ($resource === 'upload' && $method === 'POST') {
        Auth::requireAuth();
        if (empty($_FILES['file'])) {
            Response::error('No file uploaded.', 422);
        }
        $subdir = $_POST['folder'] ?? 'misc';
        $allowed = ['products', 'avatars', 'reviews', 'misc'];
        if (!in_array($subdir, $allowed, true)) {
            $subdir = 'misc';
        }
        $path = secureUpload($_FILES['file'], $subdir);
        Response::success(['path' => $path, 'url' => '../uploads/' . $path], 'Uploaded.');
    }

    Response::notFound('Endpoint not found.');
} catch (PDOException $e) {
    error_log('DB Error: ' . $e->getMessage());
    Response::error(
        $config['debug'] ? 'Database error: ' . $e->getMessage() : 'Database error.',
        500
    );
} catch (Throwable $e) {
    error_log('API Error: ' . $e->getMessage());
    Response::error(
        $config['debug'] ? $e->getMessage() : 'Server error.',
        500
    );
}

