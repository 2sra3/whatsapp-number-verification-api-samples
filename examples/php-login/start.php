<?php
// POST /start.php   body: {"mode":"signup"|"login","phone":"+20..."} (phone is optional)
// Returns the link for your "Continue with WhatsApp" button and the code for desktop users.
session_start();
header('Content-Type: application/json');
require __DIR__ . '/waverify.php';

$in = json_decode(file_get_contents('php://input'), true) ?: [];
$attempt = bin2hex(random_bytes(16));
$payload = ['reference' => $attempt]; // your own id; it comes back on the verification
if (!empty($in['phone'])) {
    $payload['expected_phone'] = $in['phone']; // only that number can complete it
}

try {
    $v = waverify('POST', '/v1/verifications', $payload);
} catch (RuntimeException $e) {
    http_response_code(502);
    echo json_encode(['error' => $e->getMessage()]);
    exit;
}

// The verification id stays on the server, in the visitor's session. The browser never sees it.
$_SESSION['wa_attempt'] = [
    'id' => $v['id'],
    'mode' => ($in['mode'] ?? '') === 'login' ? 'login' : 'signup',
];
echo json_encode(['link' => $v['link'], 'code' => $v['code'], 'send_to' => $v['send_to']]);
