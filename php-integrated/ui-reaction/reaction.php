<?php
/**
 * ui-reaction 接收端：收到前端送出的反應，檢查後寫入資料庫。
 *
 * 請求：POST，Content-Type: application/json
 *   { "topic": "...", "rid": "...", "label": "...", "page_url": "https://...",
 *     "visitor_id": "UUID", "client_time": "ISO 8601 時間" }
 * 回應：JSON
 *   成功 200 { "ok": true, "id": 新增的編號 }
 *   失敗 400 欄位不正確、403 來源網域不允許、405 不是 POST、429 送出太頻繁、500 伺服器錯誤
 *        { "ok": false, "error": "說明" }
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    rx_json(405, ['ok' => false, 'error' => '只接受 POST']);
}

try {
    $cfg = rx_config();
} catch (Throwable $e) {
    rx_json(500, ['ok' => false, 'error' => '設定錯誤']);
}

/* ---------- 來源網域：只接受同網域或 allowed_origins 裡的網域 ---------- */
$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$self   = $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? '');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin === '' && !empty($_SERVER['HTTP_REFERER'])) {
    $p = parse_url($_SERVER['HTTP_REFERER']);
    if (!empty($p['scheme']) && !empty($p['host'])) {
        $origin = $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '');
    }
}
$allowed = array_merge([$self], (array)$cfg['allowed_origins']);
if ($origin === '' || !in_array(rtrim($origin, '/'), array_map(fn($o) => rtrim((string)$o, '/'), $allowed), true)) {
    rx_json(403, ['ok' => false, 'error' => '來源網域不允許']);
}
if ($origin !== $self) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}

/* ---------- 讀取與檢查欄位 ---------- */
$raw = file_get_contents('php://input', false, null, 0, 8192);
$in  = json_decode((string)$raw, true);
if (!is_array($in)) {
    rx_json(400, ['ok' => false, 'error' => '內容不是 JSON']);
}
$str = fn(string $k): string => is_string($in[$k] ?? null) ? trim($in[$k]) : '';

$topic   = $str('topic');
$rid     = $str('rid');
$label   = $str('label');
$pageUrl = $str('page_url');
$visitor = strtolower($str('visitor_id'));
$client  = $str('client_time');

$errors = [];
if ($topic === '' || mb_strlen($topic) > 100)                      $errors[] = 'topic 要有 1 到 100 個字';
if (!preg_match('/^[A-Za-z0-9_\-:.]{1,60}$/', $rid))               $errors[] = 'rid 只能用英文、數字與 _ - : .，最長 60 個字';
if ($label === '' || mb_strlen($label) > 120)                      $errors[] = 'label 要有 1 到 120 個字';
if (!preg_match('#^https?://#i', $pageUrl) || strlen($pageUrl) > 2048) $errors[] = 'page_url 要是 http 或 https 開頭的完整網址，最長 2048 個字元';
if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/', $visitor)) $errors[] = 'visitor_id 格式不正確';
if ($errors) {
    rx_json(400, ['ok' => false, 'error' => implode('；', $errors)]);
}

/* 瀏覽器時間只供參考：格式不對就存 NULL，轉成台灣時間 */
$clientTime = null;
if ($client !== '') {
    try {
        $dt = new DateTimeImmutable($client);
        $clientTime = $dt->setTimezone(new DateTimeZone('Asia/Taipei'))->format('Y-m-d H:i:s');
    } catch (Throwable $e) {
        $clientTime = null;
    }
}

$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
$ua = mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);

try {
    $pdo = rx_pdo();
    $t   = rx_table();

    /* ---------- 防灌票 ---------- */
    $win = max(1, (int)$cfg['rate_window']);
    $q = $pdo->prepare("SELECT
            SUM(visitor_id = :v) AS by_visitor,
            COUNT(*)             AS by_ip
        FROM $t WHERE created_at >= NOW() - INTERVAL :w SECOND AND (visitor_id = :v2 OR ip = :ip)");
    $q->execute([':v' => $visitor, ':v2' => $visitor, ':w' => $win, ':ip' => $ip]);
    $r = $q->fetch() ?: ['by_visitor' => 0, 'by_ip' => 0];
    if ((int)$r['by_visitor'] >= (int)$cfg['rate_per_visitor'] || (int)$r['by_ip'] >= (int)$cfg['rate_per_ip']) {
        rx_json(429, ['ok' => false, 'error' => '送出太頻繁，請稍後再試']);
    }

    /* ---------- 寫入：created_at 用伺服器時間（台灣時間） ---------- */
    $ins = $pdo->prepare("INSERT INTO $t
        (topic, rid, label, page_url, url_hash, visitor_id, ip, user_agent, client_time, created_at)
        VALUES (:topic, :rid, :label, :url, :hash, :visitor, :ip, :ua, :ct, NOW())");
    $ins->execute([
        ':topic' => $topic, ':rid' => $rid, ':label' => $label,
        ':url' => $pageUrl, ':hash' => sha1($pageUrl),
        ':visitor' => $visitor, ':ip' => $ip, ':ua' => $ua, ':ct' => $clientTime,
    ]);
    rx_json(200, ['ok' => true, 'id' => (int)$pdo->lastInsertId()]);
} catch (Throwable $e) {
    error_log('[ui-reaction] ' . $e->getMessage());
    rx_json(500, ['ok' => false, 'error' => '伺服器錯誤，資料沒有寫入']);
}
