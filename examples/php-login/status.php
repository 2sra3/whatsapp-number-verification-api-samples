<?php
// GET /status.php  Holds the request open for up to 20 seconds while the user has not sent the message yet.
// Always ask the API from the server. Never accept "it is verified" from the browser.
session_start();
header('Content-Type: application/json');
require __DIR__ . '/waverify.php';

$attempt = $_SESSION['wa_attempt'] ?? null;
session_write_close(); // do not keep the session locked while we wait, or the visitor's other requests queue up
if (!$attempt) {
    http_response_code(404);
    echo json_encode(['status' => 'unknown_attempt']);
    exit;
}

try {
    $r = waverify('GET', '/v1/verifications/' . rawurlencode($attempt['id']) . '?wait=20');
} catch (RuntimeException $e) {
    http_response_code(502);
    echo json_encode(['status' => 'error', 'error' => $e->getMessage()]);
    exit;
}

if (($r['status'] ?? '') === 'expired') {
    echo json_encode(['status' => 'expired']);
    exit;
}
if (empty($r['verified'])) {
    echo json_encode(['status' => 'pending']); // ask again
    exit;
}

$phone = $r['phone_number']; // the number WhatsApp saw the message come from
$user = find_user($phone);
if ($user === null && $attempt['mode'] === 'login') {
    echo json_encode(['status' => 'no_account', 'phone' => $phone]);
    exit;
}
$user = $user ?? create_user($phone);

session_start(); // reopen the session to sign the user in
session_regenerate_id(true);
unset($_SESSION['wa_attempt']); // an attempt finishes once
$_SESSION['phone'] = $user['phone'];
echo json_encode(['status' => 'verified', 'phone' => $user['phone']]);
