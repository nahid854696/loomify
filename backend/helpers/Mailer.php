<?php
/**
 * Email helper using PHPMailer (with dev-mode fallback)
 * Install PHPMailer via Composer in production, or place PHPMailer in vendor/
 */

class Mailer
{
    public static function send(string $to, string $subject, string $htmlBody, string $altBody = ''): bool
    {
        $config = require __DIR__ . '/../config/app.php';
        $mailCfg = $config['mail'];

        // Dev mode: log emails instead of sending
        if (!empty($mailCfg['dev_mode'])) {
            $logDir = __DIR__ . '/../uploads/mail_logs';
            if (!is_dir($logDir)) {
                @mkdir($logDir, 0755, true);
            }
            $entry = sprintf(
                "[%s] TO: %s | SUBJECT: %s\n%s\n%s\n\n",
                date('Y-m-d H:i:s'),
                $to,
                $subject,
                $htmlBody,
                str_repeat('-', 60)
            );
            file_put_contents($logDir . '/emails.log', $entry, FILE_APPEND);
            return true;
        }

        // Production: PHPMailer
        $autoload = __DIR__ . '/../vendor/autoload.php';
        if (!file_exists($autoload)) {
            error_log('PHPMailer not installed. Run composer require phpmailer/phpmailer');
            return false;
        }
        require_once $autoload;

        try {
            $mail = new PHPMailer\PHPMailer\PHPMailer(true);
            $mail->isSMTP();
            $mail->Host       = $mailCfg['host'];
            $mail->SMTPAuth   = true;
            $mail->Username   = $mailCfg['username'];
            $mail->Password   = $mailCfg['password'];
            $mail->SMTPSecure = $mailCfg['encryption'];
            $mail->Port       = $mailCfg['port'];
            $mail->setFrom($mailCfg['from_email'], $mailCfg['from_name']);
            $mail->addAddress($to);
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body    = $htmlBody;
            $mail->AltBody = $altBody ?: strip_tags($htmlBody);
            $mail->send();
            return true;
        } catch (Throwable $e) {
            error_log('Mail error: ' . $e->getMessage());
            return false;
        }
    }

    public static function verificationEmail(string $to, string $name, string $otp, string $link): bool
    {
        $html = self::template(
            'Verify your Loomify account',
            "<p>Hi <strong>{$name}</strong>,</p>
             <p>Welcome to Loomify — Where Style Comes to Life.</p>
             <p>Your verification OTP is:</p>
             <p style='font-size:28px;letter-spacing:6px;font-weight:700;color:#1a1a1a;'>{$otp}</p>
             <p>Or click the button below to verify:</p>
             <p><a href='{$link}' style='background:#1a1a1a;color:#fff;padding:12px 28px;text-decoration:none;border-radius:6px;display:inline-block;'>Verify Email</a></p>
             <p>This code expires in 30 minutes.</p>"
        );
        return self::send($to, 'Verify your Loomify account', $html);
    }

    public static function passwordReset(string $to, string $name, string $link, string $otp): bool
    {
        $html = self::template(
            'Reset your password',
            "<p>Hi <strong>{$name}</strong>,</p>
             <p>We received a request to reset your Loomify password.</p>
             <p>OTP: <strong style='font-size:22px;letter-spacing:4px;'>{$otp}</strong></p>
             <p><a href='{$link}' style='background:#1a1a1a;color:#fff;padding:12px 28px;text-decoration:none;border-radius:6px;display:inline-block;'>Reset Password</a></p>
             <p>If you did not request this, ignore this email.</p>"
        );
        return self::send($to, 'Reset your Loomify password', $html);
    }

    public static function orderConfirmation(string $to, string $name, array $order): bool
    {
        $paymentLabels = [
            'cod' => 'Cash on Delivery',
            'bkash' => 'bKash',
            'nagad' => 'Nagad',
        ];
        $paymentMethod = $paymentLabels[$order['payment_method'] ?? 'cod'] ?? ucfirst((string)($order['payment_method'] ?? 'cod'));
        $paymentReference = !empty($order['payment_reference'])
            ? '<p>Payment Reference: <strong>' . htmlspecialchars((string)$order['payment_reference'], ENT_QUOTES, 'UTF-8') . '</strong></p>'
            : '';
        $html = self::template(
            'Order Confirmation',
            '<p>Hi <strong>' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . '</strong>,</p>'
            . '<p>Thank you for shopping with Loomify!</p>'
            . '<p>Order <strong>#' . htmlspecialchars((string)$order['order_number'], ENT_QUOTES, 'UTF-8') . '</strong> has been placed successfully.</p>'
            . '<p>Grand Total: <strong>BDT ' . number_format((float)$order['grand_total'], 2) . '</strong></p>'
            . '<p>Payment Method: <strong>' . htmlspecialchars($paymentMethod, ENT_QUOTES, 'UTF-8') . '</strong></p>'
            . $paymentReference
            . '<p>Status: ' . htmlspecialchars((string)$order['status'], ENT_QUOTES, 'UTF-8') . '</p>'
            . '<p>We will notify you when your order ships.</p>'
        );
        return self::send($to, "Order #{$order['order_number']} confirmed", $html);
    }

    public static function orderStatusUpdate(string $to, string $name, array $order): bool
    {
        $html = self::template(
            'Order Status Update',
            "<p>Hi <strong>{$name}</strong>,</p>
             <p>Your order <strong>#{$order['order_number']}</strong> is now <strong>{$order['status']}</strong>.</p>"
        );
        return self::send($to, "Order #{$order['order_number']} is {$order['status']}", $html);
    }

    private static function template(string $title, string $body): string
    {
        return "<!DOCTYPE html><html><head><meta charset='utf-8'></head>
        <body style='font-family:Georgia,serif;background:#f7f5f2;padding:40px 20px;'>
          <div style='max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.06);'>
            <div style='background:#1a1a1a;color:#f5e6d3;padding:24px 32px;text-align:center;'>
              <div style='font-size:28px;letter-spacing:4px;font-weight:700;'>LOOMIFY</div>
              <div style='font-size:12px;opacity:.7;margin-top:4px;'>Where Style Comes to Life.</div>
            </div>
            <div style='padding:32px;color:#333;line-height:1.7;'>
              <h2 style='margin-top:0;font-weight:500;'>{$title}</h2>
              {$body}
            </div>
            <div style='padding:16px 32px;background:#faf8f5;font-size:12px;color:#888;text-align:center;'>
              © " . date('Y') . " Loomify. All rights reserved.
            </div>
          </div>
        </body></html>";
    }
}
