<?php
/**
 * md-editor 留言接收端：收到 md-editor-beyond.js 送出的留言，檢查後寫入資料庫。
 *
 * 請求：POST，Content-Type: application/json
 *   { "topic", "markdown", "text", "nickname", "wants_reply", "email",
 *     "page_url", "visitor_id", "client_time", "website"（擋機器人的隱藏欄位，真人不會填） }
 * 回應：JSON
 *   成功 200 { "ok": true, "id": 新增的編號 }
 *   失敗 400 欄位不正確、403 來源網域不允許、405 不是 POST、413 內容太大、429 送出太頻繁、500 伺服器錯誤
 *        { "ok": false, "error": "說明" }
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    mdx_json(405, ['ok' => false, 'error' => '只接受 POST']);
}

try {
    $cfg = mdx_config();
} catch (Throwable $e) {
    mdx_json(500, ['ok' => false, 'error' => '設定錯誤']);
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
    mdx_json(403, ['ok' => false, 'error' => '來源網域不允許']);
}
if ($origin !== $self) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}

/* ---------- 讀取內容：最多 300000 位元組 ---------- */
$raw = file_get_contents('php://input', false, null, 0, 300001);
if ($raw !== false && strlen($raw) > 300000) {
    mdx_json(413, ['ok' => false, 'error' => '內容太大']);
}
$in = json_decode((string)$raw, true);
if (!is_array($in)) {
    mdx_json(400, ['ok' => false, 'error' => '內容不是 JSON']);
}
$str = fn(string $k): string => is_string($in[$k] ?? null) ? mdx_clean(trim($in[$k])) : '';

/* 擋機器人：隱藏欄位有填就假裝成功，不寫入 */
if ($str('website') !== '') {
    mdx_json(200, ['ok' => true, 'id' => 0]);
}

$topic    = $str('topic');
$markdown = $str('markdown');
$text     = trim(strip_tags($str('text')));
$nickname = $str('nickname');
$wants    = ($in['wants_reply'] ?? false) === true;
$email    = $wants ? strtolower($str('email')) : '';
$pageUrl  = $str('page_url');
$visitor  = strtolower($str('visitor_id'));
$client   = $str('client_time');

$min = (int)$cfg['min_chars'];
$max = (int)$cfg['max_chars'];
$len = mb_strlen($markdown);

$errors = [];
if ($topic === '' || mb_strlen($topic) > 100)                           $errors[] = 'topic 要有 1 到 100 個字';
if ($len < $min || $len > $max)                                          $errors[] = '留言要有 ' . $min . ' 到 ' . $max . ' 個字';
if (mb_strlen($nickname) > 60)                                           $errors[] = '暱稱最長 60 個字';
if ($wants && ($email === '' || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL))) $errors[] = '需要回覆時要填正確的電郵';
if (!preg_match('#^https?://#i', $pageUrl) || strlen($pageUrl) > 2048)   $errors[] = 'page_url 要是 http 或 https 開頭的完整網址，最長 2048 個字元';
if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/', $visitor)) $errors[] = 'visitor_id 格式不正確';
if ($errors) {
    mdx_json(400, ['ok' => false, 'error' => implode('；', $errors)]);
}
if (mb_strlen($text) > $max * 2) $text = mb_substr($text, 0, $max * 2);

/* 瀏覽器時間只供參考：格式不對就存 NULL，轉成台灣時間 */
$clientTime = null;
if ($client !== '') {
    try {
        $clientTime = (new DateTimeImmutable($client))->setTimezone(new DateTimeZone('Asia/Taipei'))->format('Y-m-d H:i:s');
    } catch (Throwable $e) {
        $clientTime = null;
    }
}

$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
$ua = mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);

try {
    $pdo = mdx_pdo();
    $t   = mdx_table();

    /* ---------- 防灌票 ---------- */
    $q = $pdo->prepare("SELECT
            SUM(visitor_id = :v AND created_at >= NOW() - INTERVAL :gap SECOND) AS recent,
            SUM(visitor_id = :v2) AS by_visitor,
            SUM(ip = :ip) AS by_ip
        FROM $t WHERE created_at >= NOW() - INTERVAL 1 HOUR AND (visitor_id = :v3 OR ip = :ip2)");
    $q->execute([':v' => $visitor, ':v2' => $visitor, ':v3' => $visitor, ':gap' => max(0, (int)$cfg['gap_seconds']), ':ip' => $ip, ':ip2' => $ip]);
    $r = $q->fetch() ?: [];
    if ((int)($r['recent'] ?? 0) > 0) {
        mdx_json(429, ['ok' => false, 'error' => '剛剛才送出過，請等 ' . (int)$cfg['gap_seconds'] . ' 秒再送']);
    }
    if ((int)($r['by_visitor'] ?? 0) >= (int)$cfg['per_visitor_per_hour'] || (int)($r['by_ip'] ?? 0) >= (int)$cfg['per_ip_per_hour']) {
        mdx_json(429, ['ok' => false, 'error' => '送出太頻繁，請稍後再試']);
    }

    /* ---------- 寫入：created_at 用伺服器時間（台灣時間） ---------- */
    $ins = $pdo->prepare("INSERT INTO $t
        (topic, markdown, plain_text, char_count, nickname, wants_reply, email, page_url, url_hash, visitor_id, ip, user_agent, client_time, created_at)
        VALUES (:topic, :md, :txt, :n, :nick, :wants, :email, :url, :hash, :visitor, :ip, :ua, :ct, NOW())");
    $ins->execute([
        ':topic' => $topic, ':md' => $markdown, ':txt' => $text, ':n' => $len,
        ':nick' => $nickname, ':wants' => $wants ? 1 : 0, ':email' => $email,
        ':url' => $pageUrl, ':hash' => sha1($pageUrl), ':visitor' => $visitor,
        ':ip' => $ip, ':ua' => $ua, ':ct' => $clientTime,
    ]);
    mdx_json(200, ['ok' => true, 'id' => (int)$pdo->lastInsertId()]);
} catch (Throwable $e) {
    error_log('[md-editor] ' . $e->getMessage());
    mdx_json(500, ['ok' => false, 'error' => '伺服器錯誤，留言沒有寫入']);
}
