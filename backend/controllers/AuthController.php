<?php
/**
 * Authentication Controller
 */

class AuthController
{
    public static function register(): void
    {
        $data = getJsonInput();
        $v = new Validator($data);
        $v->required('full_name', 'Full name')
          ->required('username', 'Username')->min('username', 3)
          ->required('email', 'Email')->email('email')
          ->required('phone', 'Phone')
          ->required('password', 'Password')->min('password', 8)
          ->required('confirm_password', 'Confirm password')
          ->match('confirm_password', 'password', 'Confirm password');

        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        $db = Database::getInstance();

        $stmt = $db->prepare('SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1');
        $stmt->execute([trim($data['email']), trim($data['username'])]);
        if ($stmt->fetch()) {
            Response::error('Email or username already exists.', 409);
        }

        $otp = generateOtp();
        $token = bin2hex(random_bytes(32));
        $hash = password_hash($data['password'], PASSWORD_BCRYPT);

        $stmt = $db->prepare(
            'INSERT INTO users (full_name, username, email, phone, password, verification_token, otp_code, otp_expires_at, is_verified, role)
             VALUES (?, ?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE), 0, "customer")'
        );
        $stmt->execute([
            Validator::sanitize($data['full_name']),
            Validator::sanitize($data['username']),
            strtolower(trim($data['email'])),
            Validator::sanitize($data['phone']),
            $hash,
            $token,
            $otp,
        ]);

        $userId = (int)$db->lastInsertId();
        $config = require __DIR__ . '/../config/app.php';
        $link = rtrim($config['frontend_url'], '/') . '/verify-email?token=' . $token . '&email=' . urlencode($data['email']);

        Mailer::verificationEmail($data['email'], $data['full_name'], $otp, $link);

        Response::success([
            'user_id' => $userId,
            'email'   => $data['email'],
            // Dev convenience: expose OTP when mail is in dev mode
            'dev_otp' => ($config['mail']['dev_mode'] ?? false) ? $otp : null,
        ], 'Registration successful. Please verify your email.', 201);
    }

    public static function verifyEmail(): void
    {
        $data = getJsonInput();
        $email = strtolower(trim($data['email'] ?? ''));
        $otp = trim($data['otp'] ?? '');
        $token = trim($data['token'] ?? '');

        if (!$email || (!$otp && !$token)) {
            Response::error('Email and OTP or token required.', 422);
        }

        $db = Database::getInstance();

        if ($token) {
            $stmt = $db->prepare('SELECT * FROM users WHERE email = ? AND verification_token = ? LIMIT 1');
            $stmt->execute([$email, $token]);
        } else {
            $stmt = $db->prepare('SELECT * FROM users WHERE email = ? AND otp_code = ? AND otp_expires_at > NOW() LIMIT 1');
            $stmt->execute([$email, $otp]);
        }

        $user = $stmt->fetch();
        if (!$user) {
            Response::error('Invalid or expired verification code.', 400);
        }

        $upd = $db->prepare('UPDATE users SET is_verified = 1, verification_token = NULL, otp_code = NULL, otp_expires_at = NULL WHERE id = ?');
        $upd->execute([$user['id']]);

        Response::success(null, 'Email verified successfully. You can now log in.');
    }

    public static function login(): void
    {
        $data = getJsonInput();
        $v = new Validator($data);
        $v->required('email', 'Email')->email('email')->required('password', 'Password');
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([strtolower(trim($data['email']))]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($data['password'], $user['password'])) {
            Response::error('Invalid email or password.', 401);
        }
        if ($user['status'] !== 'active') {
            Response::forbidden('Your account has been blocked.');
        }
        if (!(int)$user['is_verified']) {
            Response::error('Please verify your email before logging in.', 403, [
                'needs_verification' => true,
                'email' => $user['email'],
            ]);
        }

        $remember = !empty($data['remember']);
        Auth::login($user, $remember);
        $token = Auth::createToken($user);

        unset($user['password'], $user['remember_token'], $user['verification_token'], $user['otp_code'], $user['reset_token']);

        Response::success([
            'user'  => $user,
            'token' => $token,
        ], 'Login successful.');
    }

    public static function logout(): void
    {
        Auth::logout();
        Response::success(null, 'Logged out successfully.');
    }

    public static function me(): void
    {
        $user = Auth::resolveUser();
        if (!$user) {
            Response::unauthorized();
        }
        Response::success(['user' => $user]);
    }

    public static function forgotPassword(): void
    {
        $data = getJsonInput();
        $email = strtolower(trim($data['email'] ?? ''));
        if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Valid email required.', 422);
        }

        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        // Always success message to prevent email enumeration
        if ($user) {
            $otp = generateOtp();
            $token = bin2hex(random_bytes(32));
            $upd = $db->prepare('UPDATE users SET reset_token = ?, otp_code = ?, reset_expires_at = DATE_ADD(NOW(), INTERVAL 30 MINUTE), otp_expires_at = DATE_ADD(NOW(), INTERVAL 30 MINUTE) WHERE id = ?');
            $upd->execute([$token, $otp, $user['id']]);

            $config = require __DIR__ . '/../config/app.php';
            $link = rtrim($config['frontend_url'], '/') . '/reset-password?token=' . $token . '&email=' . urlencode($email);
            Mailer::passwordReset($email, $user['full_name'], $link, $otp);

            Response::success([
                'email'   => $email,
                'dev_otp' => ($config['mail']['dev_mode'] ?? false) ? $otp : null,
            ], 'If the email exists, a reset code has been sent.');
        }

        Response::success(['email' => $email], 'If the email exists, a reset code has been sent.');
    }

    public static function resetPassword(): void
    {
        $data = getJsonInput();
        $email = strtolower(trim($data['email'] ?? ''));
        $otp = trim($data['otp'] ?? '');
        $token = trim($data['token'] ?? '');
        $password = $data['password'] ?? '';
        $confirm = $data['confirm_password'] ?? '';

        if (!$email || (!$otp && !$token) || strlen($password) < 8 || $password !== $confirm) {
            Response::error('Invalid reset data. Password must be 8+ characters and match.', 422);
        }

        $db = Database::getInstance();
        if ($token) {
            $stmt = $db->prepare('SELECT * FROM users WHERE email = ? AND reset_token = ? AND reset_expires_at > NOW() LIMIT 1');
            $stmt->execute([$email, $token]);
        } else {
            $stmt = $db->prepare('SELECT * FROM users WHERE email = ? AND otp_code = ? AND otp_expires_at > NOW() LIMIT 1');
            $stmt->execute([$email, $otp]);
        }
        $user = $stmt->fetch();
        if (!$user) {
            Response::error('Invalid or expired reset code.', 400);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $upd = $db->prepare('UPDATE users SET password = ?, reset_token = NULL, otp_code = NULL, reset_expires_at = NULL, otp_expires_at = NULL WHERE id = ?');
        $upd->execute([$hash, $user['id']]);

        Response::success(null, 'Password reset successful. You can now log in.');
    }

    public static function resendOtp(): void
    {
        $data = getJsonInput();
        $email = strtolower(trim($data['email'] ?? ''));
        if (!$email) {
            Response::error('Email required.', 422);
        }

        $db = Database::getInstance();
        $stmt = $db->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();
        if (!$user) {
            Response::success(null, 'If the email exists, a new code has been sent.');
        }
        if ((int)$user['is_verified']) {
            Response::error('Email already verified.', 400);
        }

        $otp = generateOtp();
        $token = bin2hex(random_bytes(32));
        $upd = $db->prepare('UPDATE users SET otp_code = ?, verification_token = ?, otp_expires_at = DATE_ADD(NOW(), INTERVAL 30 MINUTE) WHERE id = ?');
        $upd->execute([$otp, $token, $user['id']]);

        $config = require __DIR__ . '/../config/app.php';
        $link = rtrim($config['frontend_url'], '/') . '/verify-email?token=' . $token . '&email=' . urlencode($email);
        Mailer::verificationEmail($email, $user['full_name'], $otp, $link);

        Response::success([
            'dev_otp' => ($config['mail']['dev_mode'] ?? false) ? $otp : null,
        ], 'Verification code resent.');
    }
}
