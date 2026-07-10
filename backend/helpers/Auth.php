<?php
/**
 * Session-based authentication helpers
 */

class Auth
{
    public static function startSession(): void
    {
        if (session_status() === PHP_SESSION_NONE) {
            $config = require __DIR__ . '/../config/app.php';
            session_name('loomify_session');
            session_set_cookie_params([
                'lifetime' => 86400 * 7,
                'path'     => '/',
                'httponly'  => true,
                'samesite'  => 'Lax',
            ]);
            session_start();
        }
    }

    public static function login(array $user, bool $remember = false): void
    {
        self::startSession();
        session_regenerate_id(true);
        $_SESSION['user_id']    = (int)$user['id'];
        $_SESSION['user_role']  = $user['role'];
        $_SESSION['user_email'] = $user['email'];
        $_SESSION['logged_in']  = true;

        if ($remember) {
            $token = bin2hex(random_bytes(32));
            $db = Database::getInstance();
            $stmt = $db->prepare('UPDATE users SET remember_token = ? WHERE id = ?');
            $stmt->execute([$token, $user['id']]);
            setcookie('loomify_remember', $token, time() + 86400 * 30, '/', '', false, true);
        }
    }

    public static function logout(): void
    {
        self::startSession();
        if (!empty($_SESSION['user_id'])) {
            $db = Database::getInstance();
            $stmt = $db->prepare('UPDATE users SET remember_token = NULL WHERE id = ?');
            $stmt->execute([$_SESSION['user_id']]);
        }
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $p = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
        }
        setcookie('loomify_remember', '', time() - 3600, '/');
        session_destroy();
    }

    public static function check(): bool
    {
        self::startSession();
        if (!empty($_SESSION['logged_in']) && !empty($_SESSION['user_id'])) {
            return true;
        }

        // Remember-me cookie
        if (!empty($_COOKIE['loomify_remember'])) {
            $db = Database::getInstance();
            $stmt = $db->prepare('SELECT id FROM users WHERE remember_token = ? AND status = "active" LIMIT 1');
            $stmt->execute([$_COOKIE['loomify_remember']]);
            $user = $stmt->fetch();
            if ($user) {
                self::login($user, true);
                return true;
            }
        }

        // Bearer token
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if ($header) {
            $tokenUser = self::userFromToken($header);
            if ($tokenUser) {
                $_SESSION['user_id'] = (int)$tokenUser['id'];
                $_SESSION['user_role'] = $tokenUser['role'];
                $_SESSION['user_email'] = $tokenUser['email'];
                $_SESSION['logged_in'] = true;
                return true;
            }
        }

        return false;
    }

    public static function user(): ?array
    {
        if (!self::check()) {
            return null;
        }
        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT id, full_name, username, email, phone, avatar, role, is_verified, status, created_at FROM users WHERE id = ?');
        $stmt->execute([$_SESSION['user_id']]);
        $user = $stmt->fetch();
        return $user ?: null;
    }

    public static function id(): ?int
    {
        self::startSession();
        return isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;
    }

    public static function isAdmin(): bool
    {
        self::startSession();
        return ($_SESSION['user_role'] ?? '') === 'admin';
    }

    public static function requireAuth(): array
    {
        $user = self::user();
        if (!$user) {
            Response::unauthorized('Please log in to continue.');
        }
        if ($user['status'] !== 'active') {
            Response::forbidden('Your account has been blocked.');
        }
        return $user;
    }

    public static function requireAdmin(): array
    {
        $user = self::requireAuth();
        if ($user['role'] !== 'admin') {
            Response::forbidden('Admin access required.');
        }
        return $user;
    }

    public static function requireVerified(): array
    {
        $user = self::requireAuth();
        if (!(int)$user['is_verified']) {
            Response::forbidden('Please verify your email before continuing.');
        }
        return $user;
    }

    /** Simple token for SPA Authorization header support */
    public static function createToken(array $user): string
    {
        $config = require __DIR__ . '/../config/app.php';
        $payload = base64_encode(json_encode([
            'uid'  => (int)$user['id'],
            'role' => $user['role'],
            'exp'  => time() + 86400 * 7,
        ]));
        $sig = hash_hmac('sha256', $payload, $config['secret_key']);
        return $payload . '.' . $sig;
    }

    public static function userFromToken(?string $token): ?array
    {
        if (!$token) {
            return null;
        }
        if (str_starts_with($token, 'Bearer ')) {
            $token = substr($token, 7);
        }
        $parts = explode('.', $token);
        if (count($parts) !== 2) {
            return null;
        }
        [$payload, $sig] = $parts;
        $config = require __DIR__ . '/../config/app.php';
        $expected = hash_hmac('sha256', $payload, $config['secret_key']);
        if (!hash_equals($expected, $sig)) {
            return null;
        }
        $data = json_decode(base64_decode($payload), true);
        if (!$data || ($data['exp'] ?? 0) < time()) {
            return null;
        }
        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT id, full_name, username, email, phone, avatar, role, is_verified, status, created_at FROM users WHERE id = ?');
        $stmt->execute([$data['uid']]);
        return $stmt->fetch() ?: null;
    }

    public static function resolveUser(): ?array
    {
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if ($header) {
            $user = self::userFromToken($header);
            if ($user) {
                self::startSession();
                $_SESSION['user_id']    = (int)$user['id'];
                $_SESSION['user_role']  = $user['role'];
                $_SESSION['user_email'] = $user['email'];
                $_SESSION['logged_in']  = true;
                return $user;
            }
        }
        return self::user();
    }
}
