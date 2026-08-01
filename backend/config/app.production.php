<?php
/**
 * Loomify Application Configuration — PRODUCTION (InfinityFree)
 *
 * Copy this file to app.production.php and update the URLs.
 * The system will auto-detect this file and use it instead of app.php.
 *
 * AFTER DEPLOYMENT, UPDATE THESE VALUES:
 * - YOUR_INFINITYFREE_DOMAIN: e.g., loomify.infinityfreeapp.com
 */

// Get the current domain automatically
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$domain = $_SERVER['HTTP_HOST'] ?? 'localhost';
$baseUrl = $protocol . '://' . $domain;

return [
    'name'            => 'Loomify',
    'tagline'         => 'Where Style Comes to Life.',
    'url'             => $baseUrl,
    'frontend_url'    => $baseUrl,                     // Frontend & backend are same domain
    'api_url'         => $baseUrl . '/backend/api',    // API endpoint
    'timezone'        => 'Asia/Dhaka',
    'debug'           => false,                        // CRITICAL: Disable debug in production

    // JWT-like session secret (REQUIRED: change this to a random STATIC string)
    // Generate one by visiting: https://www.random.org/strings/?num=1&len=64&digits=on&upperalpha=on&loweralpha=on
    // IMPORTANT: This MUST be a static value. If it changes, all login tokens become invalid!
    'secret_key'      => 'loomify_prod_CHANGE_THIS_TO_A_RANDOM_64_CHAR_STRING_abc123def456',

    // CORS allowed origins
    'allowed_origins' => [
        $baseUrl,
        'https://' . $domain,
    ],

    // Upload settings
    'upload_path'     => __DIR__ . '/../uploads/',
    'max_upload_size' => 5 * 1024 * 1024, // 5MB
    'allowed_images'  => ['jpg', 'jpeg', 'png', 'webp', 'gif'],

    // Commerce defaults
    'tax_rate'          => 8,
    'shipping_flat'     => 80,
    'free_shipping_min' => 1800,
    'currency'          => 'BDT',

    // Mail (PHPMailer SMTP – configure for production)
    'mail' => [
        'host'       => 'smtp.gmail.com',
        'port'       => 587,
        'username'   => 'your-email@gmail.com',        // ← CHANGE to your Gmail
        'password'   => 'your-app-password',            // ← CHANGE to Gmail App Password
        'from_email' => 'noreply@loomify.com',
        'from_name'  => 'Loomify',
        'encryption' => 'tls',
        // IMPORTANT: Set to false to send real emails
        'dev_mode'   => true,                           // ← Set to false for real emails
    ],
];
