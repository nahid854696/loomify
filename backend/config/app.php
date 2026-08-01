<?php
/**
 * Loomify Application Configuration
 */

return [
    'name'            => 'Loomify',
    'tagline'         => 'Where Style Comes to Life.',
    'url'             => 'http://localhost/loomify',
    'frontend_url'    => 'http://localhost:5173',
    'api_url'         => 'http://localhost/loomify/backend/api',
    'timezone'        => 'Asia/Karachi',
    'debug'           => true,

    // JWT-like session secret (change in production)
    'secret_key'      => 'loomify_change_this_secret_key_2024_university_project',

    // CORS allowed origins
    'allowed_origins' => [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost',
    ],

    // Upload settings
    'upload_path'     => __DIR__ . '/../uploads/',
    'max_upload_size' => 5 * 1024 * 1024, // 5MB
    'allowed_images'  => ['jpg', 'jpeg', 'png', 'webp', 'gif'],

    // Commerce defaults
    'tax_rate'          => 8,
    'shipping_flat'     => 1440,
    'free_shipping_min' => 18000,
    'currency'          => 'BDT',

    // Mail (PHPMailer SMTP – configure for production)
    'mail' => [
        'host'       => 'smtp.gmail.com',
        'port'       => 587,
        'username'   => 'your-email@gmail.com',
        'password'   => 'your-app-password',
        'from_email' => 'noreply@loomify.com',
        'from_name'  => 'Loomify',
        'encryption' => 'tls',
        // When true, emails are logged instead of sent (dev mode)
        'dev_mode'   => true,
    ],
];
