<?php
// Helpers for "Log in with WhatsApp" (Authenticate Users with WhatsApp, No OTP). PHP 7.4+ with the curl extension.
//
// Environment (same as the other samples):
//   WAVERIFY_BASE_URL   https://authenticate-users-with-whatsapp-no-otp.p.rapidapi.com
//   RAPIDAPI_KEY + RAPIDAPI_HOST    when you subscribed through RapidAPI
//   WAVERIFY_API_KEY                when you have a direct key

function waverify(string $method, string $path, ?array $body = null): array
{
    $base = rtrim((string) getenv('WAVERIFY_BASE_URL'), '/');
    $headers = getenv('RAPIDAPI_KEY')
        ? ['X-RapidAPI-Key: ' . getenv('RAPIDAPI_KEY'), 'X-RapidAPI-Host: ' . getenv('RAPIDAPI_HOST')]
        : ['X-API-Key: ' . getenv('WAVERIFY_API_KEY')];

    $ch = curl_init($base . $path);
    if ($body !== null) {
        $headers[] = 'Content-Type: application/json';
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    }
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30, // longer than the 20 seconds a status call may be held open
    ]);
    $raw = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    $json = json_decode((string) $raw, true) ?: [];
    if ($status >= 400 || $status === 0) {
        $code = $json['error']['code'] ?? 'verification_unavailable';
        throw new RuntimeException($code);
    }
    return $json;
}

// A tiny user store so the sample runs on its own. Replace it with your own users table.
function find_user(string $phone): ?array
{
    $users = is_file(__DIR__ . '/users.json') ? json_decode(file_get_contents(__DIR__ . '/users.json'), true) : [];
    return $users[$phone] ?? null;
}

function create_user(string $phone): array
{
    $users = is_file(__DIR__ . '/users.json') ? json_decode(file_get_contents(__DIR__ . '/users.json'), true) : [];
    $users[$phone] = ['phone' => $phone, 'created_at' => gmdate('c')];
    file_put_contents(__DIR__ . '/users.json', json_encode($users, JSON_PRETTY_PRINT), LOCK_EX);
    return $users[$phone];
}
