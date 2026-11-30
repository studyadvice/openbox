<?php
/**
 * md-editor 留言共用函式：讀取設定、單一 PDO 連線、資料表名稱、JSON 回應。
 */
declare(strict_types=1);

function mdx_config(): array
{
    static $cfg = null;
    if ($cfg === null) {
        $cfg = require __DIR__ . '/config.php';
        if (!preg_match('/^[a-z0-9_]{1,20}$/', (string)($cfg['prefix'] ?? ''))) {
            throw new RuntimeException('config.php 的 prefix 只能用小寫英文、數字與底線，最長 20 個字');
        }
    }
    return $cfg;
}

/* 整個請求只用一個 PDO 連線 */
function mdx_pdo(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $c = mdx_config();
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $c['db_host'], (int)$c['db_port'], $c['db_name']);
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        $pdo->exec("SET time_zone = '+08:00'");
    }
    return $pdo;
}

/* 資料表名稱：前綴 + 表名，前綴已在 mdx_config() 檢查過 */
function mdx_table(): string
{
    return '`' . mdx_config()['prefix'] . 'md_messages`';
}

function mdx_json(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function mdx_h(?string $s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
}

/* 去掉控制字元（保留換行與 Tab） */
function mdx_clean(string $s): string
{
    return (string)preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $s);
}
