<?php
header('Content-Type: application/json');
$header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
$token = $header;
if (str_starts_with($token, 'Bearer ')) {
    $token = substr($token, 7);
}
$parts = explode('.', $token);
$payload = $parts[0] ?? '';
$sig = $parts[1] ?? '';
$config = require __DIR__ . '/../config/app.php';
$expected = hash_hmac('sha256', $payload, $config['secret_key']);
$valid = hash_equals($expected, $sig);
$data = json_decode(base64_decode($payload), true);
echo json_encode([
    'header' => $header,
    'parts_count' => count($parts),
    'valid_sig' => $valid,
    'payload' => $data,
    'exp' => $data['exp'] ?? null,
    'now' => time(),
    'expired' => ($data['exp'] ?? 0) < time(),
]);
