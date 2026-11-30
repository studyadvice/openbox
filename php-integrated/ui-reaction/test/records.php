<?php
/**
 * ui-reaction 測試用：看最近寫進資料庫的反應與各反應的數量。
 * 只給測試用，正式上線前請刪除或限制存取。
 */
declare(strict_types=1);
require __DIR__ . '/../lib.php';

$err = '';
$rows = [];
$stats = [];
$total = 0;
$table = '';
$topic = trim((string)($_GET['topic'] ?? ''));
try {
    $table = rx_config()['prefix'] . 'reactions';
    $pdo = rx_pdo();
    $t = rx_table();
    $where = $topic !== '' ? 'WHERE topic = :topic' : '';
    $args = $topic !== '' ? [':topic' => $topic] : [];
    $q = $pdo->prepare("SELECT id, topic, rid, label, page_url, visitor_id, ip, client_time, created_at FROM $t $where ORDER BY id DESC LIMIT 50");
    $q->execute($args);
    $rows = $q->fetchAll();
    $q = $pdo->prepare("SELECT topic, rid, label, COUNT(*) AS n, MAX(created_at) AS last_at FROM $t $where GROUP BY topic, rid, label ORDER BY topic, n DESC");
    $q->execute($args);
    $stats = $q->fetchAll();
    $q = $pdo->prepare("SELECT COUNT(*) FROM $t $where");
    $q->execute($args);
    $total = (int)$q->fetchColumn();
} catch (Throwable $e) {
    $err = $e->getMessage();
}
?>
<!DOCTYPE html>
<html lang="zh-Hant" data-bs-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ui-reaction 測試：資料庫紀錄</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.6/dist/css/bootstrap.min.css">
<style>
  body { background: #0C0D0C; color: #C6C7BD; font-family: system-ui, "Noto Sans TC", sans-serif; }
  .page { max-width: 1680px; margin: 0 auto; padding: 32px 38px 80px 38px; }
  h1 { color: #5DBAE8; font-size: 1.8rem; margin: 0 0 8px 0; }
  h2 { color: #E3D322; font-size: 1.2rem; margin: 32px 0 12px 0; }
  .muted { color: #86877F; }
  table.rec { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
  table.rec th, table.rec td { border: 1px solid #2D2D2D; padding: 6px 10px; text-align: left; vertical-align: top; }
  table.rec th { background: #2D2D2D; color: #DBEDD8; white-space: nowrap; }
  table.rec td.url { max-width: 520px; word-break: break-all; color: #A3C4BC; }
  table.rec td.n { color: #E3D322; font-weight: 700; text-align: right; }
  a { color: #51DBCF; }
  .bar { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
  .bar input { background: #161716; color: #DBEDD8; border: 1px solid #86877F; border-radius: 6px; padding: 5px 12px; }
  .bar button, .bar a.btn-like { background: #0C0D0C; color: #DBEDD8; border: 1px solid #86877F; border-radius: 6px; padding: 5px 16px; text-decoration: none; }
</style>
</head>
<body>
<div class="page">
  <h1>資料庫紀錄</h1>
  <p class="muted">資料表 <code><?= rx_h($table) ?></code>，<?= $topic !== '' ? 'topic「' . rx_h($topic) . '」' : '全部' ?>共 <?= $total ?> 筆。時間都是台灣時間。</p>
  <form class="bar" method="get">
    <input name="topic" value="<?= rx_h($topic) ?>" placeholder="只看某個 topic">
    <button type="submit">篩選</button>
    <a class="btn-like" href="records.php">全部</a>
    <a class="btn-like" href="ui-reaction-demo-11-25-26.html">回測試頁</a>
  </form>
  <?php if ($err): ?><div class="alert alert-danger mt-3">錯誤：<?= rx_h($err) ?></div><?php endif; ?>

  <h2>各反應的數量</h2>
  <table class="rec">
    <tr><th>topic</th><th>rid</th><th>label</th><th>數量</th><th>最後一次</th></tr>
    <?php foreach ($stats as $s): ?>
    <tr><td><a href="?topic=<?= rx_h(urlencode($s['topic'])) ?>"><?= rx_h($s['topic']) ?></a></td><td><?= rx_h($s['rid']) ?></td><td><?= rx_h($s['label']) ?></td><td class="n"><?= (int)$s['n'] ?></td><td><?= rx_h($s['last_at']) ?></td></tr>
    <?php endforeach; ?>
    <?php if (!$stats): ?><tr><td colspan="5" class="muted">還沒有資料。</td></tr><?php endif; ?>
  </table>

  <h2>最近 50 筆</h2>
  <table class="rec">
    <tr><th>id</th><th>伺服器時間</th><th>瀏覽器時間</th><th>topic</th><th>rid</th><th>label</th><th>網址</th><th>訪客代號</th><th>IP</th></tr>
    <?php foreach ($rows as $r): ?>
    <tr>
      <td><?= (int)$r['id'] ?></td><td><?= rx_h($r['created_at']) ?></td><td><?= rx_h($r['client_time']) ?></td>
      <td><?= rx_h($r['topic']) ?></td><td><?= rx_h($r['rid']) ?></td><td><?= rx_h($r['label']) ?></td>
      <td class="url"><?= rx_h($r['page_url']) ?></td><td><?= rx_h($r['visitor_id']) ?></td><td><?= rx_h($r['ip']) ?></td>
    </tr>
    <?php endforeach; ?>
    <?php if (!$rows): ?><tr><td colspan="9" class="muted">還沒有資料。</td></tr><?php endif; ?>
  </table>
</div>
</body>
</html>
