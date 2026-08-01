<?php
/**
 * Loomify Deployment Config Export Helper
 * 
 * Run this script to verify your deployment configuration before uploading.
 * Usage: php deploy-export-config.php
 * 
 * Or upload it to your InfinityFree server and visit:
 *   https://your-domain.infinityfreeapp.com/deploy-export-config.php
 * 
 * DELETE THIS FILE AFTER VERIFICATION FOR SECURITY!
 */

header('Content-Type: text/plain; charset=utf-8');

echo "╔══════════════════════════════════════════════════════╗\n";
echo "║         LOOMIFY DEPLOYMENT CONFIG CHECKER           ║\n";
echo "╚══════════════════════════════════════════════════════╝\n\n";

// 1. PHP Version
echo "1. PHP Version: " . PHP_VERSION . "\n";
echo "   Status: " . (version_compare(PHP_VERSION, '8.2', '>=') ? "✅ OK (8.2+)" : "⚠️ Upgrade to 8.2+") . "\n\n";

// 2. Required PHP Extensions
$required = ['pdo', 'pdo_mysql', 'json', 'mbstring', 'ctype', 'session', 'fileinfo', 'openssl'];
echo "2. PHP Extensions:\n";
foreach ($required as $ext) {
    $loaded = extension_loaded($ext);
    echo "   - {$ext}: " . ($loaded ? "✅" : "❌ MISSING") . "\n";
}
echo "\n";

// 3. Directory Permissions
$dirs = [
    __DIR__ . '/backend/uploads',
    __DIR__ . '/backend/uploads/avatars',
    __DIR__ . '/backend/uploads/products',
    __DIR__ . '/backend/uploads/reviews',
    __DIR__ . '/backend/uploads/misc',
    __DIR__ . '/backend/uploads/mail_logs',
];
echo "3. Upload Directory Permissions:\n";
foreach ($dirs as $dir) {
    $exists = is_dir($dir);
    $writable = is_writable($dir);
    echo "   - " . basename(dirname($dir)) . '/' . basename($dir) . ": ";
    echo ($exists ? "✅ exists" : "❌ missing") . " / ";
    echo ($writable ? "✅ writable" : "❌ NOT writable") . "\n";
}
echo "\n";

// 4. Configuration Files
echo "4. Configuration Files:\n";
$configs = [
    '/backend/config/app.php',
    '/backend/config/app.production.php',
    '/backend/config/database.php',
    '/backend/config/database.production.php',
    '/backend/config/cors.php',
    '/backend/api/index.php',
    '/backend/api/.htaccess',
    '/.htaccess',
];
foreach ($configs as $config) {
    $path = __DIR__ . $config;
    $exists = file_exists($path);
    echo "   - {$config}: " . ($exists ? "✅" : "❌ MISSING") . "\n";
}
echo "\n";

// 5. App Configuration
echo "5. App Configuration Status:\n";
$appPath = __DIR__ . '/backend/config/app.production.php';
if (file_exists($appPath)) {
    $appConfig = require $appPath;
    echo "   - Debug mode: " . ($appConfig['debug'] ? "⚠️ ENABLED (disable for production!)" : "✅ Disabled") . "\n";
    echo "   - URL: " . $appConfig['url'] . "\n";
    echo "   - Frontend URL: " . $appConfig['frontend_url'] . "\n";
    echo "   - API URL: " . $appConfig['api_url'] . "\n";
    echo "   - Timezone: " . $appConfig['timezone'] . "\n";
    echo "   - Secret key set: " . (strlen($appConfig['secret_key']) > 20 ? "✅" : "⚠️ Too short!") . "\n";
    echo "   - SMTP dev_mode: " . ($appConfig['mail']['dev_mode'] ? "⚠️ True (emails will be logged, not sent)" : "✅ False (real emails)") . "\n";
} else {
    echo "   ⚠️  app.production.php NOT FOUND — using app.php defaults\n";
    $appConfig = require __DIR__ . '/backend/config/app.php';
    echo "   - Debug mode: ⚠️ " . ($appConfig['debug'] ? "ENABLED" : "Disabled") . "\n";
}
echo "\n";

// 6. Database Configuration
echo "6. Database Configuration:\n";
$dbPath = __DIR__ . '/backend/config/database.production.php';
if (file_exists($dbPath)) {
    $dbConfig = require $dbPath;
    echo "   - Production config: ✅ Found\n";
    echo "   - Host: " . $dbConfig['host'] . "\n";
    echo "   - Database: " . $dbConfig['dbname'] . "\n";
    echo "   - Username: " . $dbConfig['username'] . "\n";
    echo "   - Password set: " . (!empty($dbConfig['password']) ? "✅" : "❌ EMPTY") . "\n";
    
    // Test connection
    echo "\n   Testing database connection... ";
    try {
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=%s', $dbConfig['host'], $dbConfig['port'], $dbConfig['dbname'], $dbConfig['charset']);
        $pdo = new PDO($dsn, $dbConfig['username'], $dbConfig['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_TIMEOUT => 5,
        ]);
        echo "✅ Connected!\n";
        
        // Check tables
        $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
        echo "   - Tables found: " . count($tables) . "\n";
        echo "   - Table list: " . implode(', ', $tables) . "\n";
        
        // Check users
        $users = $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
        echo "   - Users in DB: " . $users . "\n";
        
        // Check products
        $products = $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
        echo "   - Products in DB: " . $products . "\n";
    } catch (PDOException $e) {
        echo "❌ FAILED: " . $e->getMessage() . "\n";
    }
} else {
    echo "   - Production config: ❌ NOT FOUND\n";
    echo "   - Using dev config (localhost)\n";
}
echo "\n";

// 7. Composer / Vendor
echo "7. Composer Dependencies:\n";
$vendorAutoload = __DIR__ . '/backend/vendor/autoload.php';
if (file_exists($vendorAutoload)) {
    echo "   - vendor/autoload.php: ✅ Found\n";
    echo "   - PHPMailer available: " . (class_exists('\\PHPMailer\\PHPMailer\\PHPMailer') ? "✅" : "❌") . "\n";
} else {
    echo "   - vendor/autoload.php: ❌ NOT FOUND (email sending will fall back to dev mode logging)\n";
}
echo "\n";

// 8. Frontend Build
echo "8. Frontend Build:\n";
$frontend = __DIR__ . '/index.html';
if (file_exists($frontend)) {
    $size = filesize($frontend);
    echo "   - index.html: ✅ Found (" . round($size / 1024, 2) . " KB)\n";
    $content = file_get_contents($frontend);
    if (str_contains($content, '<div id="root">')) {
        echo "   - React root div: ✅ Present\n";
    }
} else {
    echo "   - index.html: ❌ NOT FOUND (run 'npm run build')\n";
}
echo "\n";

echo "══════════════════════════════════════════════════════\n";
echo "  Check complete. Fix any ❌ or ⚠️ items before going live.\n";
echo "  DELETE THIS FILE AFTER VERIFICATION!\n";
echo "══════════════════════════════════════════════════════\n";
