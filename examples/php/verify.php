<?php
/**
 * Authenticate Users with WhatsApp (No OTP): end-to-end example (PHP 7.4+ with the curl extension).
 *
 *   php verify.php register            register your number (writes qr.png, scan it from WhatsApp > Linked devices)
 *   php verify.php verify [+2010...]   create a verification, print the link, wait until it is verified
 *
 * Environment:
 *   WAVERIFY_BASE_URL   RapidAPI: https://<your-rapidapi-host>.p.rapidapi.com    Direct: the API origin
 *   RAPIDAPI_KEY + RAPIDAPI_HOST        when you subscribed through RapidAPI
 *   WAVERIFY_API_KEY                    when you have a direct key
 */

$base = rtrim(getenv('WAVERIFY_BASE_URL') ?: '', '/');
if ($base === '') { fwrite(STDERR, "Set WAVERIFY_BASE_URL\n"); exit(1); }

$headers = getenv('RAPIDAPI_KEY')
    ? ['X-RapidAPI-Key: ' . getenv('RAPIDAPI_KEY'), 'X-RapidAPI-Host: ' . getenv('RAPIDAPI_HOST')]
    : ['X-API-Key: ' . getenv('WAVERIFY_API_KEY')];

function call(string $method, string $path, ?array $body = null): array {
    global $base, $headers;
    $ch = curl_init($base . $path);
    $h = $headers;
    if ($body !== null) { $h[] = 'Content-Type: application/json'; curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body)); }
    curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $h, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30]);
    $raw = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $json = json_decode((string)$raw, true) ?: [];
    if ($status >= 400) {
        $e = $json['error'] ?? [];
        throw new RuntimeException("$method $path -> $status " . ($e['code'] ?? '') . ' ' . ($e['message'] ?? ''));
    }
    return $json;
}

function registerNumber(): void {
    $state = call('POST', '/v1/number');
    $lastQr = '';
    $deadline = time() + 150;
    while (time() < $deadline) {
        $qr = $state['registration']['qr'] ?? null;
        if ($qr && $qr['payload'] !== $lastQr) {
            $lastQr = $qr['payload'];
            file_put_contents('qr.png', base64_decode(explode(',', $qr['png_data_uri'], 2)[1]));
            echo "Open qr.png and scan it: WhatsApp > Settings > Linked devices > Link a device\n";
        }
        if ($state['status'] === 'connected') { echo "Connected: {$state['number']}\n"; return; }
        $regStatus = $state['registration']['status'] ?? '';
        if (in_array($regStatus, ['failed', 'expired', 'canceled'], true)) {
            throw new RuntimeException("Registration $regStatus: " . ($state['registration']['failure_message'] ?? 'run it again'));
        }
        sleep(2);
        $state = call('GET', '/v1/number');
    }
    throw new RuntimeException('The QR expired before it was scanned. Run it again.');
}

function verifyNumber(?string $expected): void {
    $body = ['reference' => 'demo-user-1'];
    if ($expected) { $body['expected_phone'] = $expected; }
    $v = call('POST', '/v1/verifications', $body);
    echo "Send this message from the phone you want to verify:\n  {$v['link']}\n  (or send \"{$v['message']}\" to {$v['send_to']})\n";
    while (true) {
        // wait=20 holds the request open until the message arrives, so this loop makes one or two calls, not one every 2 seconds.
        $r = call('GET', '/v1/verifications/' . $v['id'] . '?wait=20');
        if ($r['verified']) { echo "Verified: {$r['phone_number']} at {$r['verified_at']}\n"; return; }
        if ($r['status'] === 'expired') { echo "Expired before the message arrived.\n"; return; }
    }
}

$cmd = $argv[1] ?? '';
if ($cmd === 'register') registerNumber();
elseif ($cmd === 'verify') verifyNumber($argv[2] ?? null);
else echo "Usage: php verify.php register | verify [expected_phone]\n";
