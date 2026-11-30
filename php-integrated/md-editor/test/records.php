<?php
/**
 * md-editor 留言測試用：看最近寫進資料庫的留言。
 * 只給測試用，正式上線前請刪除或限制存取。
 */
declare(strict_types=1);
require __DIR__ . '/../lib.php';

$err = '';
$rows = [];
$total = 0;
$wantsN = 0;
$table = '';
try {
    $table = mdx_config()['prefix'] . 'md_messages';
    $pdo = mdx_pdo();
    $t = mdx_table();
    $rows = $pdo->query("SELECT id, topic, markdown, char_count, nickname, wants_reply, email, page_url, ip, client_time, created_at FROM $t ORDER BY id DESC LIMIT 30")->fetchAll();
    $total = (int)$pdo->query("SELECT COUNT(*) FROM $t")->fetchColumn();
    $wantsN = (int)$pdo->query("SELECT COUNT(*) FROM $t WHERE wants_reply = 1 AND replied_at IS NULL")->fetchColumn();
} catch (Throwable $e) {
    $err = $e->getMessage();
}
?>
<!DOCTYPE html>
<html lang="zh-Hant" data-bs-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>md-editor 留言測試：資料庫紀錄</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.6/dist/css/bootstrap.min.css">
<style>
  body { background: #0C0D0C; color: #C6C7BD; font-family: system-ui, "Noto Sans TC", sans-serif; }
  .page { max-width: 1680px; margin: 0 auto; padding: 32px 38px 80px 38px; }
  h1 { color: #5DBAE8; font-size: 1.8rem; margin: 0 0 8px 0; }
  .muted { color: #86877F; }
  table.rec { width: 100%; border-collapse: collapse; font-size: 0.85rem; margin-top: 18px; }
  table.rec th, table.rec td { border: 1px solid #2D2D2D; padding: 6px 10px; text-align: left; vertical-align: top; }
  table.rec th { background: #2D2D2D; color: #DBEDD8; white-space: nowrap; }
  td.md { white-space: pre-wrap; max-width: 560px; color: #DBEDD8; }
  td.url { max-width: 280px; word-break: break-all; color: #A3C4BC; }
  .yes { color: #E3D322; font-weight: 700; }
  a { color: #51DBCF; }
</style>
</head>
<body>
<div class="page">
  <h1>留言紀錄</h1>
  <p class="muted">資料表 <code><?= mdx_h($table) ?></code>，共 <?= $total ?> 筆，其中 <span class="yes"><?= $wantsN ?></span> 筆需要回覆、尚未回覆。時間都是台灣時間。<a href="md-editor-beyond-demo-11-25-26.html">回測試頁</a></p>
  <?php if ($err): ?><div class="alert alert-danger">錯誤：<?= mdx_h($err) ?></div><?php endif; ?>
  <table class="rec">
    <tr><th>id</th><th>伺服器時間</th><th>topic</th><th>暱稱</th><th>需要回覆</th><th>電郵</th><th>字數</th><th>留言（Markdown 原文）</th><th>網址</th><th>IP</th></tr>
    <?php foreach ($rows as $r): ?>
    <tr>
      <td><?= (int)$r['id'] ?></td><td><?= mdx_h($r['created_at']) ?></td><td><?= mdx_h($r['topic']) ?></td>
      <td><?= mdx_h($r['nickname']) ?></td><td class="<?= $r['wants_reply'] ? 'yes' : '' ?>"><?= $r['wants_reply'] ? '是' : '否' ?></td>
      <td><?= mdx_h($r['email']) ?></td><td><?= (int)$r['char_count'] ?></td>
      <td class="md"><?= mdx_h($r['markdown']) ?></td><td class="url"><?= mdx_h($r['page_url']) ?></td><td><?= mdx_h($r['ip']) ?></td>
    </tr>
    <?php endforeach; ?>
    <?php if (!$rows): ?><tr><td colspan="10" class="muted">還沒有資料。</td></tr><?php endif; ?>
  </table>
</div>
</body>
</html>
