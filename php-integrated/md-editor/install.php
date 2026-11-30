<?php
/**
 * md-editor 留言安裝：建立資料表「前綴 + md_messages」。
 * 按下按鈕才建立；資料表已經存在時不會改動。這支程式不會自己改名或刪除，用完請自行處理。
 * 相容 MariaDB 10.0：utf8mb4 一個字最多 4 位元組，10.0 預設索引上限 767 位元組，
 * 所以 topic 用 VARCHAR(100)（索引 400 位元組）；完整網址另存 sha1 雜湊值建索引。
 * replied_at 先留空，以後做後台時用來標記已回覆。
 */
declare(strict_types=1);
require __DIR__ . '/lib.php';

$msgs = [];
$cfg = null;
$exists = false;
$rows = 0;
$table = '';

try {
    $cfg = mdx_config();
    $table = $cfg['prefix'] . 'md_messages';
    $pdo = mdx_pdo();

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && ($_POST['do'] ?? '') === 'create') {
        $t = mdx_table();
        $pdo->exec("CREATE TABLE IF NOT EXISTS $t (
            `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            `topic`       VARCHAR(100)  NOT NULL,
            `markdown`    MEDIUMTEXT    NOT NULL,
            `plain_text`  MEDIUMTEXT    NOT NULL,
            `char_count`  INT UNSIGNED  NOT NULL DEFAULT 0,
            `nickname`    VARCHAR(60)   NOT NULL DEFAULT '',
            `wants_reply` TINYINT(1)    NOT NULL DEFAULT 0,
            `email`       VARCHAR(254)  NOT NULL DEFAULT '',
            `page_url`    VARCHAR(2048) NOT NULL,
            `url_hash`    CHAR(40)      NOT NULL,
            `visitor_id`  CHAR(36)      NOT NULL,
            `ip`          VARCHAR(45)   NOT NULL,
            `user_agent`  VARCHAR(255)  NOT NULL DEFAULT '',
            `client_time` DATETIME      NULL,
            `created_at`  DATETIME      NOT NULL,
            `replied_at`  DATETIME      NULL,
            PRIMARY KEY (`id`),
            KEY `idx_topic` (`topic`),
            KEY `idx_created` (`created_at`),
            KEY `idx_url` (`url_hash`),
            KEY `idx_visitor` (`visitor_id`, `created_at`),
            KEY `idx_reply` (`wants_reply`, `replied_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
        $msgs[] = ['success', '資料表 ' . $table . ' 已建立（原本就存在時不會改動）。'];
    }

    $q = $pdo->prepare('SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?');
    $q->execute([$table]);
    $exists = (int)$q->fetchColumn() > 0;
    if ($exists) $rows = (int)$pdo->query('SELECT COUNT(*) FROM ' . mdx_table())->fetchColumn();
    $ver = (string)$pdo->query('SELECT VERSION()')->fetchColumn();
    $now = (string)$pdo->query('SELECT NOW()')->fetchColumn();
    $msgs[] = ['info', '資料庫連線成功：' . $ver . '，資料庫目前時間 ' . $now . '（台灣時間）。'];
} catch (Throwable $e) {
    $msgs[] = ['danger', '錯誤：' . $e->getMessage()];
}
?>
<!DOCTYPE html>
<html lang="zh-Hant" data-bs-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>md-editor 留言安裝</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.6/dist/css/bootstrap.min.css">
<style>
  body { background: #0C0D0C; color: #C6C7BD; font-family: system-ui, "Noto Sans TC", sans-serif; }
  .page { max-width: 1680px; margin: 0 auto; padding: 32px 38px 80px 38px; }
  h1 { color: #5DBAE8; font-size: 1.8rem; margin: 0 0 18px 0; }
  table.info { border-collapse: collapse; margin: 0 0 28px 0; min-width: 660px; }
  table.info th, table.info td { border: 1px solid #2D2D2D; padding: 8px 16px; text-align: left; }
  table.info th { background: #2D2D2D; color: #DBEDD8; width: 200px; }
  code { color: #FF91D7; }
  .btn-key { background: #51DBCF; color: #0C0D0C; border: 0; font-weight: 700; padding: 8px 28px; }
  .btn-key:hover { background: #DBEDD8; color: #0C0D0C; }
</style>
</head>
<body>
<div class="page">
  <h1>md-editor 留言安裝</h1>
  <?php foreach ($msgs as [$kind, $text]): ?>
    <div class="alert alert-<?= mdx_h($kind) ?>"><?= mdx_h($text) ?></div>
  <?php endforeach; ?>
  <?php if ($cfg): ?>
  <table class="info">
    <tr><th>資料庫</th><td><?= mdx_h($cfg['db_host']) ?>:<?= (int)$cfg['db_port'] ?> / <?= mdx_h($cfg['db_name']) ?></td></tr>
    <tr><th>資料表</th><td><code><?= mdx_h($table) ?></code>（前綴 <code><?= mdx_h($cfg['prefix']) ?></code>，在 config.php 設定）</td></tr>
    <tr><th>狀態</th><td><?= $exists ? '已存在，目前 ' . $rows . ' 筆資料' : '尚未建立' ?></td></tr>
  </table>
  <form method="post">
    <input type="hidden" name="do" value="create">
    <button type="submit" class="btn btn-key"><?= $exists ? '再檢查一次（不會改動資料）' : '建立資料表' ?></button>
  </form>
  <?php endif; ?>
  <p class="mt-5" style="color:#86877F">這支程式不會自己改名或刪除。正式上線後，請自行刪除或限制存取。</p>
</div>
</body>
</html>
